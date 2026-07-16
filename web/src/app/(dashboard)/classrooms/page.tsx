'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download, Minus, Plus, Sparkles, Ticket, Trash2 } from 'lucide-react'
import { ClassroomMap } from '@/components/classroom-map/classroom-map'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { useToast } from '@/components/ui/toaster'
import { api, ApiAsset, ApiBuilding, ApiClassroom, getSessionUser } from '@/lib/api'
import { assetTypeLabel, priorityColor, priorityLabel, roomTypeLabel, statusColor, statusLabel } from '@/lib/utils'

interface ClassroomMapData {
  classroom: { id: string; name: string; floor: number; type: string; gridWidth: number; gridHeight: number }
  assets: ApiAsset[]
  gridWidth: number
  gridHeight: number
}

const priorityOptions = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const
const classroomTypeOptions = ['CLASSROOM', 'LABORATORY', 'WORKSHOP', 'OFFICE'] as const

const teacherKeywords = ['docente', 'proyector', 'pizarra', 'profesor']

function isTeacherAsset(asset: ApiAsset) {
  return asset.posY === 0
    || asset.type === 'PROJECTOR'
    || asset.type === 'BOARD'
    || teacherKeywords.some((keyword) => asset.label.toLowerCase().includes(keyword))
}

function sortByLabel(a: ApiAsset, b: ApiAsset) {
  return a.label.localeCompare(b.label, 'es', { numeric: true })
}

export default function ClassroomsPage() {
  const session = getSessionUser()
  const canManageSpaces = session?.role === 'ADMIN' || session?.role === 'TECHNICIAN'
  const { toast } = useToast()

  const [buildings, setBuildings] = useState<ApiBuilding[]>([])
  const [classrooms, setClassrooms] = useState<ApiClassroom[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mapData, setMapData] = useState<ClassroomMapData | null>(null)
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [layoutMode, setLayoutMode] = useState(false)
  const [ticketForm, setTicketForm] = useState({ title: '', description: '', priority: 'MEDIUM' as typeof priorityOptions[number] })
  const [ticketFeedback, setTicketFeedback] = useState<string | null>(null)
  const [layoutFeedback, setLayoutFeedback] = useState<string | null>(null)
  const [classroomFeedback, setClassroomFeedback] = useState<string | null>(null)
  const [submittingTicket, setSubmittingTicket] = useState(false)
  const [savingLayout, setSavingLayout] = useState(false)
  const [savingClassroom, setSavingClassroom] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteAssetDialogOpen, setDeleteAssetDialogOpen] = useState(false)
  const [classroomForm, setClassroomForm] = useState({
    name: '',
    buildingId: '',
    floor: '1',
    type: 'CLASSROOM' as typeof classroomTypeOptions[number],
    gridWidth: '8',
    gridHeight: '6',
  })

  const syncMapData = useCallback((data: ClassroomMapData) => {
    setMapData(data)
    setSelectedAssetId((current) => {
      if (current && data.assets.some((asset) => asset.id === current)) return current
      return data.assets.find((asset) => asset.posY > 0)?.id || data.assets[0]?.id || null
    })
  }, [])

  const loadClassrooms = useCallback(async () => {
    const data = await api.getClassrooms()
    const nextSelectedId = data.some((item) => item.id === selectedId) ? selectedId : data[0]?.id || null
    setClassrooms(data)
    setSelectedId(nextSelectedId)

    if (nextSelectedId && mapData?.classroom.id !== nextSelectedId) {
      const firstMap = await api.getClassroomMap(nextSelectedId)
      syncMapData(firstMap)
    }
  }, [mapData?.classroom.id, selectedId, syncMapData])

  const loadMap = useCallback(async (classroomId: string) => {
    const data = await api.getClassroomMap(classroomId)
    syncMapData(data)
  }, [syncMapData])

  useEffect(() => {
    loadClassrooms().catch(console.error)
  }, [loadClassrooms])

  useEffect(() => {
    if (!canManageSpaces) return
    api.getBuildings()
      .then((items) => {
        setBuildings(items)
        setClassroomForm((current) => ({ ...current, buildingId: current.buildingId || items[0]?.id || '' }))
      })
      .catch(console.error)
  }, [canManageSpaces])

  useEffect(() => {
    if (!selectedId) return
    if (mapData?.classroom.id === selectedId) return
    loadMap(selectedId).catch(console.error)
  }, [loadMap, mapData?.classroom.id, selectedId])

  const selectedAsset = useMemo(() => mapData?.assets.find((asset) => asset.id === selectedAssetId) || null, [mapData, selectedAssetId])

  useEffect(() => {
    if (!selectedAsset) return
    setTicketForm((current) => {
      if (current.title && !current.title.startsWith('Incidencia en ')) return current
      return { ...current, title: `Incidencia en ${selectedAsset.label}` }
    })
  }, [selectedAsset])

  async function downloadQr(classroomId: string, classroomName: string) {
    const qrUrl = await api.getQrCodeObjectUrl(classroomId)
    const link = document.createElement('a')
    link.href = qrUrl
    link.download = `qr-${classroomName}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(qrUrl), 1000)
  }

  function appendMapAsset(asset: ApiAsset) {
    setMapData((current) => {
      if (!current) return current
      const assets = [...current.assets, asset].sort((a, b) => (a.posY - b.posY) || (a.posX - b.posX))
      return { ...current, assets }
    })
  }

  function updateClassroomCounters(classroomId: string, updater: (counts: ApiClassroom['_count']) => ApiClassroom['_count']) {
    setClassrooms((current) => current.map((item) => item.id === classroomId ? { ...item, _count: updater(item._count) } : item))
  }

  async function persistLayout(payload: { gridWidth?: number; gridHeight?: number; assets?: Array<{ id: string; posX: number; posY: number }> }, successMessage: string) {
    if (!selectedId) return

    setSavingLayout(true)
    setLayoutFeedback(null)

    try {
      const updated = await api.updateClassroomLayout(selectedId, payload)
      syncMapData(updated)
      setLayoutFeedback(successMessage)
      toast({ title: 'Layout actualizado', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo actualizar el layout del aula.'
      setLayoutFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingLayout(false)
    }
  }

  async function createTicket() {
    if (!selectedId || !selectedAsset) return

    setSubmittingTicket(true)
    setTicketFeedback(null)

    try {
      await api.createTicket({
        title: ticketForm.title.trim(),
        description: ticketForm.description.trim(),
        priority: ticketForm.priority,
        assetId: selectedAsset.id,
        classroomId: selectedId,
      })

      setTicketFeedback('Incidencia registrada correctamente en este activo.')
      setTicketForm({ title: `Incidencia en ${selectedAsset.label}`, description: '', priority: 'MEDIUM' })
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, tickets: counts.tickets + 1 }))
      toast({ title: 'Incidencia registrada', description: `Ticket abierto en ${selectedAsset.label}.`, variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo registrar la incidencia.'
      setTicketFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSubmittingTicket(false)
    }
  }

  async function moveSelectedAsset(posX: number, posY: number) {
    if (!canManageSpaces || !selectedAsset) return
    await persistLayout({ assets: [{ id: selectedAsset.id, posX, posY }] }, `Activo movido a columna ${posX}${posY === 0 ? ' en frente docente' : `, fila ${posY}`}.`)
  }

  async function nudgeSelectedAsset(deltaX: number, deltaY: number) {
    if (!selectedAsset || !mapData) return
    const nextX = selectedAsset.posX + deltaX
    const nextY = selectedAsset.posY + deltaY

    if (nextX < 1 || nextX > mapData.gridWidth || nextY < 0 || nextY > mapData.gridHeight) {
      setLayoutFeedback('Ese movimiento sale del mapa del aula.')
      return
    }

    await moveSelectedAsset(nextX, nextY)
  }

  async function createTeacherAsset(type: ApiAsset['type'], label: string) {
    if (!canManageSpaces || !mapData || !selectedId) return

    const midpoint = Math.ceil(mapData.gridWidth / 2)
    const preferred = [midpoint, midpoint - 1, midpoint + 1, 1, mapData.gridWidth]
      .filter((value, index, list) => value >= 1 && value <= mapData.gridWidth && list.indexOf(value) === index)
    const posX = preferred.find((x) => !mapData.assets.some((asset) => asset.posX === x && asset.posY === 0))

    if (!posX) {
      setLayoutFeedback('La franja docente ya esta ocupada. Mueve un activo o libera espacio primero.')
      return
    }

    setSavingLayout(true)
    setLayoutFeedback(null)

    try {
      const created = await api.createAsset({
        classroomId: selectedId,
        type,
        label,
        posX,
        posY: 0,
        status: 'OK',
      })

      appendMapAsset(created)
      setSelectedAssetId(created.id)
      setLayoutFeedback(`${label} agregado en la franja docente.`)
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, assets: counts.assets + 1, tickets: counts.tickets }))
      toast({ title: label, description: 'Agregado en la franja docente.', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo crear el activo docente.'
      setLayoutFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingLayout(false)
    }
  }

  async function removeSelectedAsset() {
    if (!canManageSpaces || !selectedAsset || !selectedId) return

    setSavingLayout(true)
    setLayoutFeedback(null)

    try {
      await api.deleteAsset(selectedAsset.id)
      setMapData((current) => current ? { ...current, assets: current.assets.filter((asset) => asset.id !== selectedAsset.id) } : current)
      setSelectedAssetId(null)
      setLayoutFeedback('Activo eliminado del layout correctamente.')
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, assets: Math.max(0, counts.assets - 1), tickets: counts.tickets }))
      toast({ title: 'Activo eliminado', variant: 'info' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo eliminar el activo.'
      setLayoutFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingLayout(false)
      setDeleteAssetDialogOpen(false)
    }
  }

  async function resizeGrid(deltaWidth: number, deltaHeight: number) {
    if (!canManageSpaces || !mapData) return

    const nextWidth = mapData.gridWidth + deltaWidth
    const nextHeight = mapData.gridHeight + deltaHeight

    await persistLayout(
      { gridWidth: nextWidth, gridHeight: nextHeight },
      `Malla actualizada a ${nextWidth} columnas por ${nextHeight} filas.`,
    )
  }

  async function autoArrangeLayout() {
    if (!canManageSpaces || !mapData) return

    const teacherAssets = mapData.assets.filter(isTeacherAsset).sort(sortByLabel)
    const roomAssets = mapData.assets.filter((asset) => !isTeacherAsset(asset)).sort((a, b) => {
      const priority: Record<ApiAsset['type'], number> = {
        DESK: 1,
        COMPUTER: 1,
        TABLE: 2,
        CHAIR: 3,
        EQUIPMENT: 4,
        OTHER: 5,
        PROJECTOR: 6,
        BOARD: 7,
      }
      const byType = (priority[a.type] ?? 99) - (priority[b.type] ?? 99)
      return byType || sortByLabel(a, b)
    })

    const midpoint = Math.ceil(mapData.gridWidth / 2)
    const teacherSlots = [midpoint, midpoint - 1, midpoint + 1, 1, mapData.gridWidth]
      .filter((value, index, list) => value >= 1 && value <= mapData.gridWidth && list.indexOf(value) === index)

    const assets = [
      ...teacherAssets.map((asset, index) => ({
        id: asset.id,
        posX: teacherSlots[index] || Math.min(index + 1, mapData.gridWidth),
        posY: 0,
      })),
      ...roomAssets.map((asset, index) => ({
        id: asset.id,
        posX: (index % mapData.gridWidth) + 1,
        posY: Math.floor(index / mapData.gridWidth) + 1,
      })),
    ]

    await persistLayout({ assets }, 'Layout autoordenado con frente docente y distribucion regular del inventario.')
  }

  async function createClassroom() {
    if (!canManageSpaces) return

    setSavingClassroom(true)
    setClassroomFeedback(null)

    try {
      await api.createClassroom({
        name: classroomForm.name.trim(),
        buildingId: classroomForm.buildingId,
        floor: Number(classroomForm.floor),
        type: classroomForm.type,
        gridWidth: Number(classroomForm.gridWidth),
        gridHeight: Number(classroomForm.gridHeight),
      })

      setClassroomFeedback('Aula creada correctamente.')
      setClassroomForm((current) => ({
        ...current,
        name: '',
        floor: '1',
        type: 'CLASSROOM',
        gridWidth: '8',
        gridHeight: '6',
      }))
      await loadClassrooms()
      toast({ title: 'Aula creada', description: `${classroomForm.name.trim()} agregada correctamente.`, variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo crear el aula.'
      setClassroomFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingClassroom(false)
    }
  }

  async function deleteCurrentClassroom() {
    if (!canManageSpaces || !selectedId) return

    setSavingClassroom(true)
    setClassroomFeedback(null)

    try {
      await api.deleteClassroom(selectedId)
      setClassroomFeedback('Aula eliminada correctamente.')
      setMapData(null)
      setSelectedAssetId(null)
      await loadClassrooms()
      toast({ title: 'Aula eliminada', variant: 'info' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo eliminar el aula.'
      setClassroomFeedback(msg)
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingClassroom(false)
      setDeleteDialogOpen(false)
    }
  }

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Eliminar aula"
        description="¿Estás seguro? Se eliminarán todos los activos asociados. Esta acción no se puede deshacer."
        confirmLabel="Eliminar aula"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={deleteCurrentClassroom}
        loading={savingClassroom}
      />
      <ConfirmDialog
        open={deleteAssetDialogOpen}
        onOpenChange={setDeleteAssetDialogOpen}
        title="Quitar activo"
        description={`¿Eliminar "${selectedAsset?.label}" del mapa? Esta acción no se puede deshacer.`}
        confirmLabel="Quitar activo"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={removeSelectedAsset}
        loading={savingLayout}
      />

      <PageIntro
        eyebrow="Espacios"
        title="Mapa operativo de aulas y laboratorios"
        description="Gestiona aulas, inventario y layout desde una sola vista." 
        aside={
          <div className="grid gap-4 sm:grid-cols-3">
            <IntroMetric label="Espacios" value={classrooms.length} />
            <IntroMetric label="Activos" value={classrooms.reduce((sum, item) => sum + item._count.assets, 0)} />
            <IntroMetric label="Reportes" value={classrooms.reduce((sum, item) => sum + item._count.tickets, 0)} />
          </div>
        }
      />

      <section className="grid gap-6 grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-4">
          {canManageSpaces && (
            <Card className="rounded-xl border-border bg-card">
              <CardHeader>
                <CardTitle className="text-stone-800">Administrar aulas</CardTitle>
                <CardDescription className="text-stone-500">Alta y baja manual de espacios.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  <input
                    value={classroomForm.name}
                    onChange={(e) => setClassroomForm((current) => ({ ...current, name: e.target.value }))}
                    className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                    placeholder="Nombre del aula o laboratorio"
                  />
                  <select
                    value={classroomForm.buildingId}
                    onChange={(e) => setClassroomForm((current) => ({ ...current, buildingId: e.target.value }))}
                    className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                  >
                    {buildings.map((building) => (
                      <option key={building.id} value={building.id}>{building.name}</option>
                    ))}
                  </select>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="number"
                      min={1}
                      value={classroomForm.floor}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, floor: e.target.value }))}
                      className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                      placeholder="Piso"
                    />
                    <select
                      value={classroomForm.type}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, type: e.target.value as typeof classroomTypeOptions[number] }))}
                      className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                    >
                      {classroomTypeOptions.map((type) => (
                        <option key={type} value={type}>{roomTypeLabel(type)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="number"
                      min={4}
                      max={20}
                      value={classroomForm.gridWidth}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, gridWidth: e.target.value }))}
                      className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                      placeholder="Columnas"
                    />
                    <input
                      type="number"
                      min={4}
                      max={20}
                      value={classroomForm.gridHeight}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, gridHeight: e.target.value }))}
                      className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                      placeholder="Filas"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    className="rounded-xl bg-warm-600 hover:bg-warm-500"
                    disabled={savingClassroom || !classroomForm.name.trim() || !classroomForm.buildingId}
                    onClick={createClassroom}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Crear aula manualmente
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-xl border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                    disabled={savingClassroom || !selectedId}
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar aula seleccionada
                  </Button>
                </div>

                <div className="rounded-xl border border-border bg-raised p-3 text-sm text-stone-600">
                  Un aula con tickets historicos no se puede eliminar.
                </div>

                {classroomFeedback && <p className="text-sm text-stone-600">{classroomFeedback}</p>}
              </CardContent>
            </Card>
          )}

          {classrooms.map((classroom) => {
            const active = classroom.id === selectedId
            return (
              <button
                key={classroom.id}
                type="button"
                onClick={() => {
                  setSelectedId(classroom.id)
                  setTicketFeedback(null)
                  setLayoutFeedback(null)
                }}
                className={`w-full rounded-xl border p-4 sm:p-5 text-left transition ${active ? 'border-warm-300 bg-warm-50' : 'border-border bg-card hover:bg-raised'}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-stone-800">{classroom.name}</p>
                    <p className="mt-1 text-sm text-stone-500">{classroom.building.name} · Piso {classroom.floor}</p>
                  </div>
                  <Badge className="rounded-md bg-raised text-stone-700">{roomTypeLabel(classroom.type)}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-stone-600">
                  <div className="rounded-xl border border-border bg-raised px-3 py-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">Activos</p>
                    <p className="mt-1 text-xl font-semibold text-stone-800">{classroom._count.assets}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-raised px-3 py-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">Tickets</p>
                    <p className="mt-1 text-xl font-semibold text-stone-800">{classroom._count.tickets}</p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="space-y-6">
          <Card className="rounded-xl border-border bg-card">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-stone-800">{mapData?.classroom.name || 'Cargando aula...'}</CardTitle>
                  <CardDescription className="text-stone-500">
                    {(classrooms.find((item) => item.id === selectedId)?.building.name || '')} · {mapData ? roomTypeLabel(mapData.classroom.type) : ''}
                  </CardDescription>
                </div>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
                  {selectedId && (
                    <Button variant="outline" className="w-full sm:w-auto border-border bg-raised text-stone-700 hover:bg-raised" onClick={() => downloadQr(selectedId, mapData?.classroom.name || 'aula')}>
                      <Download className="mr-2 h-4 w-4" />
                      Descargar QR
                    </Button>
                  )}

                  {canManageSpaces && (
                    <>
                      <Button variant="outline" className="w-full sm:w-auto border-border bg-card text-stone-800" onClick={() => setLayoutMode((current) => !current)}>
                        {layoutMode ? 'Bloquear layout' : 'Editar layout'}
                      </Button>
                      <Button variant="outline" className="w-full sm:w-auto border-border bg-card text-stone-800" onClick={autoArrangeLayout} disabled={savingLayout || !mapData}>
                        <Sparkles className="mr-2 h-4 w-4" /> Autoordenar
                      </Button>
                      <Button variant="outline" className="w-full sm:w-auto border-border bg-card text-stone-800" onClick={() => createTeacherAsset('TABLE', `Puesto docente ${mapData?.classroom.name || ''}`)} disabled={savingLayout}>
                        <Plus className="mr-2 h-4 w-4" /> Puesto docente
                      </Button>
                      <Button variant="outline" className="w-full sm:w-auto border-border bg-card text-stone-800" onClick={() => createTeacherAsset('COMPUTER', `PC docente ${mapData?.classroom.name || ''}`)} disabled={savingLayout}>
                        <Plus className="mr-2 h-4 w-4" /> PC docente
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {mapData && (
                <ClassroomMap
                  assets={mapData.assets}
                  gridWidth={mapData.gridWidth}
                  gridHeight={mapData.gridHeight}
                  roomType={mapData.classroom.type}
                  selectedAssetId={selectedAssetId}
                   editable={canManageSpaces && layoutMode}
                  onSelect={(asset) => {
                    setSelectedAssetId(asset.id)
                    setTicketFeedback(null)
                    setLayoutFeedback(null)
                  }}
                  onEmptySelect={(x, y) => moveSelectedAsset(x, y)}
                />
              )}
            </CardContent>
          </Card>

          {canManageSpaces && layoutMode && selectedAsset && (
            <Card className="rounded-xl border-warm-200 bg-warm-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-800">Edicion de layout</p>
                    <p className="mt-1 text-sm text-stone-600">Haz clic en una celda vacia o usa estos controles para mover, eliminar o reorganizar el activo seleccionado.</p>
                  </div>
                  <Badge className="border border-warm-200 bg-white text-warm-700">Admin</Badge>
                </div>
                <div className="mt-4 rounded-xl border border-border bg-white p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.2em] text-stone-400">Malla del aula</p>
                      <p className="mt-1 text-sm font-medium text-stone-800">{mapData?.gridWidth} columnas · {mapData?.gridHeight} filas</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" className="border-border bg-card text-stone-800" onClick={() => resizeGrid(-1, 0)} disabled={savingLayout || !mapData || mapData.gridWidth <= 4}>
                        <Minus className="mr-2 h-4 w-4" /> Columna
                      </Button>
                      <Button variant="outline" className="border-border bg-card text-stone-800" onClick={() => resizeGrid(1, 0)} disabled={savingLayout || !mapData}>
                        <Plus className="mr-2 h-4 w-4" /> Columna
                      </Button>
                      <Button variant="outline" className="border-border bg-card text-stone-800" onClick={() => resizeGrid(0, -1)} disabled={savingLayout || !mapData || mapData.gridHeight <= 4}>
                        <Minus className="mr-2 h-4 w-4" /> Fila
                      </Button>
                      <Button variant="outline" className="border-border bg-card text-stone-800" onClick={() => resizeGrid(0, 1)} disabled={savingLayout || !mapData}>
                        <Plus className="mr-2 h-4 w-4" /> Fila
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div />
                  <Button variant="outline" className="border-border bg-white text-stone-800" onClick={() => nudgeSelectedAsset(0, -1)} disabled={savingLayout || selectedAsset.posY <= 0}>
                    <ArrowUp className="mr-2 h-4 w-4" /> Arriba
                  </Button>
                  <div />
                  <Button variant="outline" className="border-border bg-white text-stone-800" onClick={() => nudgeSelectedAsset(-1, 0)} disabled={savingLayout || selectedAsset.posX <= 1}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Izquierda
                  </Button>
                  <Button variant="outline" className="border-border bg-white text-stone-800" onClick={() => nudgeSelectedAsset(0, 1)} disabled={savingLayout || !mapData || selectedAsset.posY >= mapData.gridHeight}>
                    <ArrowDown className="mr-2 h-4 w-4" /> Abajo
                  </Button>
                  <Button variant="outline" className="border-border bg-white text-stone-800" onClick={() => nudgeSelectedAsset(1, 0)} disabled={savingLayout || !mapData || selectedAsset.posX >= mapData.gridWidth}>
                    <ArrowRight className="mr-2 h-4 w-4" /> Derecha
                  </Button>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Button variant="outline" className="border-border bg-white text-stone-800" onClick={autoArrangeLayout} disabled={savingLayout || !mapData}>
                    <Sparkles className="mr-2 h-4 w-4" /> Autoordenar aula
                  </Button>
                  <Button variant="outline" className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50" onClick={() => setDeleteAssetDialogOpen(true)} disabled={savingLayout || !selectedAsset}>
                    <Trash2 className="mr-2 h-4 w-4" /> Quitar activo
                  </Button>
                </div>
                {layoutFeedback && <p className="mt-3 text-sm text-stone-600">{layoutFeedback}</p>}
              </CardContent>
            </Card>
          )}

          <div className="space-y-6">
            <Card className="rounded-xl border-border bg-card">
              <CardHeader>
                <CardTitle className="text-stone-800">Activo enfocado</CardTitle>
                <CardDescription className="text-stone-500">Detalle del activo seleccionado.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedAsset ? (
                  <>
                    <div className="space-y-4 rounded-lg border border-border bg-raised p-4 sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-xl font-semibold text-stone-800 sm:text-2xl">{selectedAsset.label}</p>
                          <p className="mt-1 text-sm text-stone-500">{assetTypeLabel(selectedAsset.type)}</p>
                        </div>
                        <Badge className={statusColor(selectedAsset.status)}>{statusLabel(selectedAsset.status)}</Badge>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-border bg-card px-4 py-3">
                          <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">Fila</p>
                          <p className="mt-1 text-xl font-semibold text-stone-800">{selectedAsset.posY === 0 ? 'Frente docente' : selectedAsset.posY}</p>
                        </div>
                        <div className="rounded-xl border border-border bg-card px-4 py-3">
                          <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">Columna</p>
                          <p className="mt-1 text-xl font-semibold text-stone-800">{selectedAsset.posX}</p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                        <Ticket className="h-4 w-4" /> Registrar incidencia
                      </div>
                      <p className="mt-2 text-sm text-stone-500">Crea el ticket directamente sobre este activo.</p>
                      <div className="mt-4 space-y-3">
                        <input
                          value={ticketForm.title}
                          onChange={(e) => setTicketForm((current) => ({ ...current, title: e.target.value }))}
                          className="h-11 w-full rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                          placeholder="Titulo del incidente"
                        />
                        <textarea
                          value={ticketForm.description}
                          onChange={(e) => setTicketForm((current) => ({ ...current, description: e.target.value }))}
                          className="min-h-28 w-full rounded-xl border border-border bg-raised px-3 py-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                          placeholder="Describe claramente que falla, como se manifiesta y desde cuando ocurre."
                        />
                        <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
                          <select
                            value={ticketForm.priority}
                            onChange={(e) => setTicketForm((current) => ({ ...current, priority: e.target.value as typeof priorityOptions[number] }))}
                            className="h-11 rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                          >
                            {priorityOptions.map((priority) => (
                              <option key={priority} value={priority}>{priorityLabel(priority)}</option>
                            ))}
                          </select>
                          <Button
                            className="rounded-xl bg-warm-600 hover:bg-warm-500"
                            disabled={submittingTicket || !ticketForm.title.trim() || !ticketForm.description.trim()}
                            onClick={createTicket}
                          >
                            {submittingTicket ? 'Registrando...' : 'Abrir ticket en este activo'}
                          </Button>
                        </div>
                        <div className={`inline-flex rounded-full px-3 py-1 text-xs ${priorityColor(ticketForm.priority)}`}>
                          Prioridad seleccionada: {priorityLabel(ticketForm.priority)}
                        </div>
                        {ticketFeedback && <p className="text-sm text-stone-600">{ticketFeedback}</p>}
                      </div>
                    </div>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-stone-500"
                  >
                    Selecciona un activo para ver su ficha y registrar una incidencia.
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}
