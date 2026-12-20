'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Download,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Ticket,
  Trash2,
} from 'lucide-react'
import { ClassroomMap } from '@/components/classroom-map/classroom-map'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input, Select, Textarea } from '@/components/ui/input'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { api, ApiAsset, ApiBuilding, ApiClassroom, getSessionUser } from '@/lib/api'
import { assetTypeLabel, priorityLabel, roomTypeLabel, statusColor, statusLabel, cn } from '@/lib/utils'

interface ClassroomMapData {
  classroom: { id: string; name: string; floor: number; type: string; gridWidth: number; gridHeight: number }
  assets: ApiAsset[]
  gridWidth: number
  gridHeight: number
}

const priorityOptions = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const
const classroomTypeOptions = ['CLASSROOM', 'LABORATORY', 'WORKSHOP', 'OFFICE'] as const
const quickSymptoms = ['No enciende', 'Pantalla dañada', 'Sin conexión a internet', 'Proyector borroso', 'Silla rota', 'No da señal']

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
  const [loadingClassrooms, setLoadingClassrooms] = useState(true)
  const [classroomsError, setClassroomsError] = useState(false)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mapData, setMapData] = useState<ClassroomMapData | null>(null)
  const [mapLoading, setMapLoading] = useState(false)
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [layoutMode, setLayoutMode] = useState(false)
  const [ticketForm, setTicketForm] = useState({ title: '', description: '', priority: 'MEDIUM' as typeof priorityOptions[number] })
  const [aiSuggestion, setAiSuggestion] = useState<{ priority: string; confidence: number } | null>(null)
  const [classifying, setClassifying] = useState(false)
  const [ticketFeedback, setTicketFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [layoutFeedback, setLayoutFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [classroomFeedback, setClassroomFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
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

  const refreshClassrooms = useCallback(async (preferId?: string | null, clearMap = false) => {
    setClassroomsError(false)
    try {
      const data = await api.getClassrooms()
      setClassrooms(data)
      setSelectedId((current) => {
        const candidate = preferId ?? current
        if (candidate && data.some((item: ApiClassroom) => item.id === candidate)) return candidate
        return data[0]?.id || null
      })
      if (clearMap) {
        setMapData(null)
        setSelectedAssetId(null)
      }
    } catch (error) {
      console.error(error)
      setClassroomsError(true)
    } finally {
      setLoadingClassrooms(false)
    }
  }, [])

  const loadMap = useCallback(async (classroomId: string) => {
    setMapLoading(true)
    try {
      const data = await api.getClassroomMap(classroomId)
      syncMapData(data)
    } catch (error) {
      console.error(error)
      toast({ title: 'No se pudo cargar el aula', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'error' })
    } finally {
      setMapLoading(false)
    }
  }, [syncMapData, toast])

  useEffect(() => {
    refreshClassrooms()
  }, [refreshClassrooms])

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
    loadMap(selectedId)
  }, [loadMap, mapData?.classroom.id, selectedId])

  const mapReady = Boolean(mapData && mapData.classroom.id === selectedId)
  const selectedAsset = useMemo(
    () => (mapReady && mapData ? mapData.assets.find((asset) => asset.id === selectedAssetId) || null : null),
    [mapData, mapReady, selectedAssetId],
  )
  const selectedClassroom = useMemo(() => classrooms.find((item) => item.id === selectedId) || null, [classrooms, selectedId])

  const filteredClassrooms = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return classrooms
    return classrooms.filter((item) =>
      [item.name, item.building?.name].filter(Boolean).some((value) => value!.toLowerCase().includes(q)),
    )
  }, [classrooms, search])

  useEffect(() => {
    if (!selectedAsset) return
    setTicketForm((current) => {
      if (current.title && !current.title.startsWith('Incidencia en ')) return current
      return { ...current, title: `Incidencia en ${selectedAsset.label}` }
    })
  }, [selectedAsset])

  async function downloadQr(classroomId: string, classroomName: string) {
    try {
      const qrUrl = await api.getQrCodeObjectUrl(classroomId)
      const link = document.createElement('a')
      link.href = qrUrl
      link.download = `qr-${classroomName}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(qrUrl), 1500)
      toast({ title: 'QR descargado', description: classroomName, variant: 'success' })
    } catch (error) {
      toast({ title: 'No se pudo descargar el QR', description: error instanceof Error ? error.message : undefined, variant: 'error' })
    }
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
      setLayoutFeedback({ type: 'success', text: successMessage })
      toast({ title: 'Layout actualizado', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo actualizar el layout del aula.'
      setLayoutFeedback({ type: 'error', text: msg })
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingLayout(false)
    }
  }

  async function suggestPriority(text: string) {
    const cleaned = text.trim()
    if (cleaned.length < 5) return
    setClassifying(true)
    try {
      const result = await api.classifyTicket(cleaned) as { detectedPriority?: string; priorityConfidence?: number }
      if (result?.detectedPriority && (priorityOptions as readonly string[]).includes(result.detectedPriority)) {
        setTicketForm((current) => ({ ...current, priority: result.detectedPriority as typeof priorityOptions[number] }))
        setAiSuggestion({ priority: result.detectedPriority, confidence: result.priorityConfidence ?? 0 })
      }
    } catch {
      // El clasificador es una ayuda opcional; si falla, el usuario elige la prioridad manualmente.
    } finally {
      setClassifying(false)
    }
  }

  function applySymptom(symptom: string) {
    const currentDesc = ticketForm.description.trim().replace(/\.$/, '')
    const nextDesc = currentDesc ? `${currentDesc}. ${symptom}.` : `${symptom}.`
    setTicketForm((current) => ({ ...current, description: nextDesc }))
    setTicketFeedback(null)
    suggestPriority(nextDesc)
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

      setTicketFeedback({ type: 'success', text: `Incidencia registrada sobre ${selectedAsset.label}.` })
      setTicketForm({ title: `Incidencia en ${selectedAsset.label}`, description: '', priority: 'MEDIUM' })
      setAiSuggestion(null)
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, tickets: counts.tickets + 1 }))
      toast({ title: 'Incidencia registrada', description: `Ticket abierto en ${selectedAsset.label}.`, variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo registrar la incidencia.'
      setTicketFeedback({ type: 'error', text: msg })
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSubmittingTicket(false)
    }
  }

  async function moveSelectedAsset(posX: number, posY: number) {
    if (!canManageSpaces || !selectedAsset) return
    await persistLayout({ assets: [{ id: selectedAsset.id, posX, posY }] }, `Activo movido a columna ${posX}${posY === 0 ? ', frente docente' : `, fila ${posY}`}.`)
  }

  async function nudgeSelectedAsset(deltaX: number, deltaY: number) {
    if (!selectedAsset || !mapData) return
    const nextX = selectedAsset.posX + deltaX
    const nextY = selectedAsset.posY + deltaY

    if (nextX < 1 || nextX > mapData.gridWidth || nextY < 0 || nextY > mapData.gridHeight) {
      setLayoutFeedback({ type: 'error', text: 'Ese movimiento sale del mapa del aula.' })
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
      setLayoutFeedback({ type: 'error', text: 'La franja docente está ocupada. Mueve un activo o libera espacio primero.' })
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
      setLayoutFeedback({ type: 'success', text: `${label} agregado en la franja docente.` })
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, assets: counts.assets + 1, tickets: counts.tickets }))
      toast({ title: label, description: 'Agregado en la franja docente.', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo crear el activo docente.'
      setLayoutFeedback({ type: 'error', text: msg })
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
      setLayoutFeedback({ type: 'success', text: 'Activo eliminado del layout.' })
      updateClassroomCounters(selectedId, (counts) => ({ ...counts, assets: Math.max(0, counts.assets - 1), tickets: counts.tickets }))
      toast({ title: 'Activo eliminado', variant: 'info' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo eliminar el activo.'
      setLayoutFeedback({ type: 'error', text: msg })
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

    await persistLayout({ assets }, 'Layout autoordenado con frente docente y distribución regular del inventario.')
  }

  async function createClassroom() {
    if (!canManageSpaces) return

    setSavingClassroom(true)
    setClassroomFeedback(null)

    try {
      const created = await api.createClassroom({
        name: classroomForm.name.trim(),
        buildingId: classroomForm.buildingId,
        floor: Number(classroomForm.floor),
        type: classroomForm.type,
        gridWidth: Number(classroomForm.gridWidth),
        gridHeight: Number(classroomForm.gridHeight),
      }) as { id?: string } | undefined

      setClassroomFeedback({ type: 'success', text: 'Aula creada correctamente.' })
      const createdName = classroomForm.name.trim()
      setClassroomForm((current) => ({
        ...current,
        name: '',
        floor: '1',
        type: 'CLASSROOM',
        gridWidth: '8',
        gridHeight: '6',
      }))
      await refreshClassrooms(created?.id)
      setShowCreate(false)
      toast({ title: 'Aula creada', description: `${createdName} agregada correctamente.`, variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo crear el aula.'
      setClassroomFeedback({ type: 'error', text: msg })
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
      setClassroomFeedback({ type: 'success', text: 'Aula eliminada correctamente.' })
      await refreshClassrooms(null, true)
      toast({ title: 'Aula eliminada', variant: 'info' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo eliminar el aula.'
      setClassroomFeedback({ type: 'error', text: msg })
      toast({ title: 'Error', description: msg, variant: 'error' })
    } finally {
      setSavingClassroom(false)
      setDeleteDialogOpen(false)
    }
  }

  const totalAssets = useMemo(() => classrooms.reduce((sum, item) => sum + (item._count?.assets ?? 0), 0), [classrooms])
  const totalTickets = useMemo(() => classrooms.reduce((sum, item) => sum + (item._count?.tickets ?? 0), 0), [classrooms])

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Eliminar aula"
        description="Se eliminará el aula y sus activos asociados. Las aulas con tickets históricos no se pueden eliminar. Esta acción no se puede deshacer."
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
        description={`¿Eliminar "${selectedAsset?.label ?? 'este activo'}" del mapa? Esta acción no se puede deshacer.`}
        confirmLabel="Quitar activo"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={removeSelectedAsset}
        loading={savingLayout}
      />

      <PageIntro
        title="Aulas y laboratorios"
        description="Explora el mapa de cada espacio, revisa su inventario y reporta incidencias en el activo exacto."
        aside={
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <IntroMetric label="Espacios" value={classrooms.length} />
            <IntroMetric label="Activos" value={totalAssets} />
            <IntroMetric label="Reportes" value={totalTickets} />
          </div>
        }
      />

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        {/* Selector de aulas */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Espacios</CardTitle>
                <span className="font-mono text-[11px] text-fg-faint tabular">{filteredClassrooms.length}/{classrooms.length}</span>
              </div>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" aria-hidden="true" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar aula o edificio"
                  aria-label="Buscar aula o edificio"
                  className="h-10 pl-9 text-[13px]"
                />
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              {loadingClassrooms ? (
                <div className="space-y-2 px-1">
                  {[0, 1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-[62px] w-full rounded-xl" />)}
                </div>
              ) : classroomsError ? (
                <div className="rounded-xl border border-danger/25 bg-danger/[0.07] p-3.5 text-center">
                  <p className="text-xs text-fg-soft">No se pudieron cargar las aulas.</p>
                  <button type="button" onClick={() => refreshClassrooms()} className="focus-ring mt-2 text-xs font-semibold text-signal-300 hover:underline">
                    Reintentar
                  </button>
                </div>
              ) : filteredClassrooms.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-sm font-medium text-fg-soft">{classrooms.length === 0 ? 'Aún no hay aulas' : 'Sin coincidencias'}</p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {classrooms.length === 0 ? 'Crea el primer espacio para empezar.' : 'Prueba con otro nombre o edificio.'}
                  </p>
                </div>
              ) : (
                <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1 scroll-thin sm:max-h-[420px] xl:max-h-[calc(100dvh-430px)]">
                  {filteredClassrooms.map((classroom) => {
                    const active = classroom.id === selectedId
                    return (
                      <button
                        key={classroom.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(classroom.id)
                          setTicketFeedback(null)
                          setLayoutFeedback(null)
                          setAiSuggestion(null)
                          setLayoutMode(false)
                        }}
                        aria-pressed={active}
                        className={cn(
                          'focus-ring group w-full rounded-xl border px-3 py-2.5 text-left transition-colors duration-150',
                          active
                            ? 'border-signal/45 bg-signal/[0.08]'
                            : 'border-transparent bg-transparent hover:border-subtle hover:bg-subtle/60',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn('truncate text-[13px] font-semibold leading-snug', active ? 'text-fg' : 'text-fg-soft group-hover:text-fg')}>
                            {classroom.name}
                          </p>
                          <Badge variant="secondary" className="shrink-0 px-2 py-0 text-[10px]">{roomTypeLabel(classroom.type)}</Badge>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-fg-faint">{classroom.building?.name} · Piso {classroom.floor}</p>
                        <div className="mt-2 flex items-center gap-3 font-mono text-[10px] text-fg-faint tabular">
                          <span>{classroom._count.assets} {classroom._count.assets === 1 ? 'activo' : 'activos'}</span>
                          <span className={classroom._count.tickets > 0 ? 'text-signal-300' : ''}>
                            {classroom._count.tickets} {classroom._count.tickets === 1 ? 'ticket' : 'tickets'}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {canManageSpaces && (
            <Card>
              <CardHeader className="pb-3">
                <button
                  type="button"
                  onClick={() => setShowCreate((current) => !current)}
                  aria-expanded={showCreate}
                  className="focus-ring flex w-full items-center justify-between gap-2 rounded-lg text-left"
                >
                  <div>
                    <CardTitle className="text-[15px]">Nuevo espacio</CardTitle>
                    <CardDescription>Da de alta un aula o laboratorio.</CardDescription>
                  </div>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-fg-faint transition-transform duration-200', showCreate && 'rotate-180')} aria-hidden="true" />
                </button>
              </CardHeader>
              {showCreate && (
                <CardContent className="space-y-3.5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-fg-soft">Nombre</span>
                    <Input
                      value={classroomForm.name}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, name: e.target.value }))}
                      placeholder="Aula 305 · Laboratorio de Suelos"
                      className="h-10 text-[13px]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-fg-soft">Edificio</span>
                    <Select
                      value={classroomForm.buildingId}
                      onChange={(e) => setClassroomForm((current) => ({ ...current, buildingId: e.target.value }))}
                      className="h-10 text-[13px]"
                    >
                      {buildings.map((building) => (
                        <option key={building.id} value={building.id}>{building.name}</option>
                      ))}
                    </Select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-fg-soft">Piso</span>
                      <Input
                        type="number"
                        min={1}
                        value={classroomForm.floor}
                        onChange={(e) => setClassroomForm((current) => ({ ...current, floor: e.target.value }))}
                        className="h-10 text-[13px]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-fg-soft">Tipo</span>
                      <Select
                        value={classroomForm.type}
                        onChange={(e) => setClassroomForm((current) => ({ ...current, type: e.target.value as typeof classroomTypeOptions[number] }))}
                        className="h-10 text-[13px]"
                      >
                        {classroomTypeOptions.map((type) => (
                          <option key={type} value={type}>{roomTypeLabel(type)}</option>
                        ))}
                      </Select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-fg-soft">Columnas</span>
                      <Input
                        type="number"
                        min={4}
                        max={20}
                        value={classroomForm.gridWidth}
                        onChange={(e) => setClassroomForm((current) => ({ ...current, gridWidth: e.target.value }))}
                        className="h-10 text-[13px]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-fg-soft">Filas</span>
                      <Input
                        type="number"
                        min={4}
                        max={20}
                        value={classroomForm.gridHeight}
                        onChange={(e) => setClassroomForm((current) => ({ ...current, gridHeight: e.target.value }))}
                        className="h-10 text-[13px]"
                      />
                    </label>
                  </div>
                  {classroomFeedback && (
                    <p role="status" className={cn('rounded-lg border px-3 py-2 text-xs', classroomFeedback.type === 'success' ? 'border-ok/25 bg-ok/10 text-ok' : 'border-danger/25 bg-danger/10 text-danger')}>
                      {classroomFeedback.text}
                    </p>
                  )}
                  <Button
                    className="w-full"
                    disabled={savingClassroom || !classroomForm.name.trim() || !classroomForm.buildingId}
                    onClick={createClassroom}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {savingClassroom ? 'Creando…' : 'Crear espacio'}
                  </Button>
                </CardContent>
              )}
            </Card>
          )}
        </div>

        {/* Mapa y gestión del aula */}
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-lg">
                      {mapReady ? mapData!.classroom.name : loadingClassrooms ? 'Cargando aulas…' : selectedClassroom?.name || 'Selecciona un aula'}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {selectedClassroom ? `${selectedClassroom.building?.name} · Piso ${selectedClassroom.floor} · ${roomTypeLabel(selectedClassroom.type)}` : 'Elige un espacio de la lista para ver su mapa.'}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canManageSpaces && selectedId && (
                      <Button size="sm" variant="secondary" onClick={() => downloadQr(selectedId, mapData?.classroom.name || 'aula')}>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" /> QR
                      </Button>
                    )}
                    {canManageSpaces && (mapReady) && (
                      <>
                        <Button
                          size="sm"
                          variant={layoutMode ? 'default' : 'secondary'}
                          aria-pressed={layoutMode}
                          onClick={() => setLayoutMode((current) => !current)}
                        >
                          {layoutMode ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                          {layoutMode ? 'Bloquear edición' : 'Editar layout'}
                        </Button>
                        <Button size="sm" variant="secondary" onClick={autoArrangeLayout} disabled={savingLayout}>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Autoordenar
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => createTeacherAsset('TABLE', `Puesto docente ${mapData?.classroom.name || ''}`)} disabled={savingLayout}>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Puesto docente
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => createTeacherAsset('COMPUTER', `PC docente ${mapData?.classroom.name || ''}`)} disabled={savingLayout}>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> PC docente
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-danger hover:bg-danger/10 hover:text-danger"
                          onClick={() => setDeleteDialogOpen(true)}
                          disabled={savingClassroom || !selectedId}
                          aria-label="Eliminar aula seleccionada"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingClassrooms ? (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-2xl" />
                  <Skeleton className="h-[320px] w-full rounded-2xl" />
                </div>
              ) : classroomsError ? (
                <div className="rounded-xl border border-danger/25 bg-danger/[0.07] px-4 py-8 text-center">
                  <p className="text-sm font-medium text-fg">No se pudo cargar el mapa</p>
                  <button type="button" onClick={() => refreshClassrooms()} className="focus-ring mt-2 text-xs font-semibold text-signal-300 hover:underline">
                    Reintentar
                  </button>
                </div>
              ) : !selectedId ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-14 text-center">
                  <p className="text-sm font-medium text-fg-soft">Sin espacios para mostrar</p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
                    {canManageSpaces ? 'Crea un aula o laboratorio para empezar a registrar su inventario.' : 'Aún no hay aulas registradas.'}
                  </p>
                </div>
              ) : mapLoading && !mapReady ? (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-2xl" />
                  <Skeleton className="h-[320px] w-full rounded-2xl" />
                </div>
              ) : mapReady && mapData ? (
                <>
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
                      setAiSuggestion(null)
                      setLayoutFeedback(null)
                    }}
                    onEmptySelect={(x, y) => { if (selectedAsset) moveSelectedAsset(x, y) }}
                  />

                  {canManageSpaces && layoutMode && (
                    <div className="mt-5 space-y-4 border-t border-subtle pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-fg">Edición de layout</p>
                          <p className="mt-0.5 text-xs text-fg-muted">Selecciona un activo y haz clic en una celda vacía o usa los controles.</p>
                        </div>
                        <span className="rounded-full border border-signal/30 bg-signal/10 px-2.5 py-0.5 font-mono text-[10px] text-signal-300">Malla {mapData.gridWidth} × {mapData.gridHeight}</span>
                      </div>

                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                        <div className="rounded-xl border border-subtle bg-ink-900/60 p-3.5">
                          <p className="text-xs font-medium text-fg-soft">Tamaño de la malla</p>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="mr-auto font-mono text-[10px] text-fg-faint">Columnas</span>
                              <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => resizeGrid(-1, 0)} disabled={savingLayout || !mapData || mapData.gridWidth <= 4} aria-label="Quitar columna">
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => resizeGrid(1, 0)} disabled={savingLayout || !mapData} aria-label="Agregar columna">
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="mr-auto font-mono text-[10px] text-fg-faint">Filas</span>
                              <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => resizeGrid(0, -1)} disabled={savingLayout || !mapData || mapData.gridHeight <= 4} aria-label="Quitar fila">
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => resizeGrid(0, 1)} disabled={savingLayout || !mapData} aria-label="Agregar fila">
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-subtle bg-ink-900/60 p-3.5">
                          <p className="text-center text-xs font-medium text-fg-soft">Mover activo</p>
                          <div className="mx-auto mt-2.5 grid w-fit grid-cols-3 gap-1.5">
                            <span />
                            <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => nudgeSelectedAsset(0, -1)} disabled={savingLayout || !selectedAsset || selectedAsset.posY <= 0} aria-label="Mover arriba">
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <span />
                            <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => nudgeSelectedAsset(-1, 0)} disabled={savingLayout || !selectedAsset || selectedAsset.posX <= 1} aria-label="Mover izquierda">
                              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => nudgeSelectedAsset(0, 1)} disabled={savingLayout || !selectedAsset || !mapData || selectedAsset.posY >= mapData.gridHeight} aria-label="Mover abajo">
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button size="icon" variant="secondary" className="h-9 w-9" onClick={() => nudgeSelectedAsset(1, 0)} disabled={savingLayout || !selectedAsset || !mapData || selectedAsset.posX >= mapData.gridWidth} aria-label="Mover derecha">
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>

                        <div className="rounded-xl border border-subtle bg-ink-900/60 p-3.5">
                          <p className="text-xs font-medium text-fg-soft">Acciones</p>
                          <div className="mt-3 flex flex-col gap-2">
                            <Button size="sm" variant="secondary" onClick={autoArrangeLayout} disabled={savingLayout || !mapData}>
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Autoordenar aula
                            </Button>
                            <Button size="sm" variant="ghost" className="justify-start text-danger hover:bg-danger/10 hover:text-danger" onClick={() => setDeleteAssetDialogOpen(true)} disabled={savingLayout || !selectedAsset}>
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Quitar activo seleccionado
                            </Button>
                          </div>
                        </div>
                      </div>

                      {layoutFeedback && (
                        <p role="status" className={cn('rounded-lg border px-3 py-2 text-xs', layoutFeedback.type === 'success' ? 'border-ok/25 bg-ok/10 text-ok' : 'border-danger/25 bg-danger/10 text-danger')}>
                          {layoutFeedback.text}
                        </p>
                      )}
                    </div>
                  )}

                  {!layoutMode && layoutFeedback && (
                    <p role="status" className={cn('mt-4 rounded-lg border px-3 py-2 text-xs', layoutFeedback.type === 'success' ? 'border-ok/25 bg-ok/10 text-ok' : 'border-danger/25 bg-danger/10 text-danger')}>
                      {layoutFeedback.text}
                    </p>
                  )}
                </>
              ) : null}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Activo enfocado */}
            <Card>
              <CardHeader>
                <CardTitle>Activo seleccionado</CardTitle>
                <CardDescription>Detalle del activo marcado en el mapa.</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedAsset ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-subtle bg-ink-900/70 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-display text-lg font-semibold tracking-tight text-fg">{selectedAsset.label}</p>
                        <p className="mt-0.5 text-xs text-fg-muted">{assetTypeLabel(selectedAsset.type)}</p>
                      </div>
                      <Badge className={statusColor(selectedAsset.status)}>{statusLabel(selectedAsset.status)}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-subtle bg-card px-3.5 py-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">Fila</p>
                        <p className="mt-1 font-display text-lg font-semibold text-fg">{selectedAsset.posY === 0 ? 'Frente docente' : selectedAsset.posY}</p>
                      </div>
                      <div className="rounded-xl border border-subtle bg-card px-3.5 py-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">Columna</p>
                        <p className="mt-1 font-display text-lg font-semibold text-fg tabular">{selectedAsset.posX}</p>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-fg-faint">
                      Selecciona otro activo en el mapa para inspeccionarlo o reportar una incidencia sobre él.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-10 text-center">
                    <p className="text-sm font-medium text-fg-soft">Ningún activo seleccionado</p>
                    <p className="mt-1 text-xs text-fg-muted">Toca un activo del mapa para ver su ficha.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Reportar incidencia */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 text-signal-300">
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <CardTitle>Reportar incidencia</CardTitle>
                    <CardDescription>
                      {selectedAsset ? `Se creará un ticket sobre ${selectedAsset.label}.` : 'Selecciona un activo en el mapa para continuar.'}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {selectedAsset ? (
                  <div className="space-y-3.5">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-fg-soft">Título</span>
                      <Input
                        value={ticketForm.title}
                        onChange={(e) => setTicketForm((current) => ({ ...current, title: e.target.value }))}
                        placeholder="Título del incidente"
                        className="h-10 text-[13px]"
                      />
                    </label>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label htmlFor="ticket-description" className="text-xs font-medium text-fg-soft">Descripción</label>
                        <button
                          type="button"
                          onClick={() => suggestPriority(ticketForm.description)}
                          disabled={classifying || ticketForm.description.trim().length < 5}
                          className="focus-ring inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-signal-300 transition-colors hover:bg-signal/10 disabled:opacity-40"
                        >
                          <Sparkles className={cn('h-3 w-3', classifying && 'animate-pulse-soft')} aria-hidden="true" />
                          {classifying ? 'Analizando…' : 'Sugerir prioridad'}
                        </button>
                      </div>
                      <Textarea
                        id="ticket-description"
                        value={ticketForm.description}
                        onChange={(e) => { setTicketForm((current) => ({ ...current, description: e.target.value })); setTicketFeedback(null) }}
                        placeholder="¿Qué falla, cómo se manifiesta y desde cuándo ocurre?"
                        className="min-h-[92px] text-[13px]"
                      />
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {quickSymptoms.map((symptom) => (
                          <button
                            key={symptom}
                            type="button"
                            onClick={() => applySymptom(symptom)}
                            className="focus-ring btn-press min-h-9 rounded-full border border-border bg-subtle/60 px-3 py-1.5 text-[11px] text-fg-muted transition-colors hover:border-signal/30 hover:bg-signal/[0.07] hover:text-fg"
                          >
                            {symptom}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ticket-priority" className="mb-1.5 block text-xs font-medium text-fg-soft">Prioridad</label>
                      <Select
                        id="ticket-priority"
                        value={ticketForm.priority}
                        onChange={(e) => setTicketForm((current) => ({ ...current, priority: e.target.value as typeof priorityOptions[number] }))}
                        className="h-10 text-[13px]"
                      >
                        {priorityOptions.map((priority) => (
                          <option key={priority} value={priority}>{priorityLabel(priority)}</option>
                        ))}
                      </Select>
                      {aiSuggestion && (
                        <p className="mt-1.5 text-[11px] text-fg-muted">
                          Prioridad sugerida por IA: <span className="font-medium text-signal-300">{priorityLabel(aiSuggestion.priority)}</span>
                          {aiSuggestion.confidence ? ` (${Math.round(aiSuggestion.confidence * 100)}% de confianza)` : ''}. Puedes cambiarla.
                        </p>
                      )}
                    </div>

                    {ticketFeedback && (
                      <p role="status" className={cn('rounded-lg border px-3 py-2 text-xs', ticketFeedback.type === 'success' ? 'border-ok/25 bg-ok/10 text-ok' : 'border-danger/25 bg-danger/10 text-danger')}>
                        {ticketFeedback.text}
                      </p>
                    )}

                    <Button
                      className="w-full"
                      disabled={submittingTicket || !ticketForm.title.trim() || !ticketForm.description.trim()}
                      onClick={createTicket}
                    >
                      {submittingTicket ? (
                        <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-on-signal/25 border-t-on-signal" aria-hidden="true" />
                      ) : (
                        <Ticket className="h-4 w-4" aria-hidden="true" />
                      )}
                      {submittingTicket ? 'Registrando…' : 'Abrir ticket en este activo'}
                    </Button>
                    <p className="text-[11px] text-fg-faint">
                      Describe el problema con claridad; los técnicos verán la ubicación y el activo automáticamente.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-10 text-center">
                    <p className="text-sm font-medium text-fg-soft">Elige un activo</p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
                      Selecciona un activo en el mapa para registrar una incidencia sobre él.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}
