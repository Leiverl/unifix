'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  Download,
  Printer,
  QrCode,
  ScanLine,
  Search,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { api } from '@/lib/api'
import { cn, roomTypeLabel } from '@/lib/utils'

interface Classroom {
  id: string
  name: string
  floor: number
  type: string
  building: { name: string }
}

type QrItem =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'error' }

const EASE = [0.23, 1, 0.32, 1] as const
const ALL_BUILDINGS = '__all__'

function spaceCount(count: number) {
  return count === 1 ? '1 espacio' : `${count} espacios`
}

export default function QrCodesPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [qrState, setQrState] = useState<Record<string, QrItem>>({})
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState(ALL_BUILDINGS)
  const [downloading, setDownloading] = useState<Record<string, boolean>>({})
  const [downloaded, setDownloaded] = useState<Record<string, boolean>>({})

  const urlsRef = useRef<Record<string, string>>({})
  const runIdRef = useRef(0)
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const reduceMotion = useReducedMotion()
  const { toast } = useToast()

  const fetchQr = useCallback(async (classroomId: string, runId: number) => {
    setQrState((current) => ({ ...current, [classroomId]: { status: 'loading' } }))
    try {
      const url = await api.getQrCodeObjectUrl(classroomId)
      if (runId !== runIdRef.current) {
        URL.revokeObjectURL(url)
        return
      }
      const previous = urlsRef.current[classroomId]
      if (previous) URL.revokeObjectURL(previous)
      urlsRef.current[classroomId] = url
      setQrState((current) => ({ ...current, [classroomId]: { status: 'ready', url } }))
    } catch (err) {
      console.error(err)
      if (runId !== runIdRef.current) return
      setQrState((current) => ({ ...current, [classroomId]: { status: 'error' } }))
    }
  }, [])

  const loadClassrooms = useCallback(async () => {
    const runId = ++runIdRef.current
    setLoading(true)
    setError(false)

    Object.values(urlsRef.current).forEach((url) => URL.revokeObjectURL(url))
    urlsRef.current = {}

    try {
      const data = await api.getClassrooms()
      if (runId !== runIdRef.current) return
      const list = Array.isArray(data) ? data : []
      setClassrooms(list)
      setQrState(
        Object.fromEntries(list.map((classroom) => [classroom.id, { status: 'loading' } as QrItem])),
      )
      setLoading(false)
      list.forEach((classroom) => {
        void fetchQr(classroom.id, runId)
      })
    } catch (err) {
      if (runId !== runIdRef.current) return
      console.error(err)
      setError(true)
      setLoading(false)
    }
  }, [fetchQr])

  useEffect(() => {
    loadClassrooms()
    const timers = timersRef.current
    return () => {
      runIdRef.current += 1
      Object.values(urlsRef.current).forEach((url) => URL.revokeObjectURL(url))
      urlsRef.current = {}
      Object.values(timers).forEach((timer) => clearTimeout(timer))
      timersRef.current = {}
    }
  }, [loadClassrooms])

  const buildingNames = useMemo(() => {
    const names = Array.from(
      new Set(classrooms.map((classroom) => classroom.building?.name).filter(Boolean)),
    )
    return names.sort((a, b) => a.localeCompare(b, 'es'))
  }, [classrooms])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return classrooms.filter((classroom) => {
      if (buildingFilter !== ALL_BUILDINGS && classroom.building?.name !== buildingFilter) {
        return false
      }
      if (!q) return true
      return [classroom.name, classroom.building?.name, roomTypeLabel(classroom.type)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    })
  }, [buildingFilter, classrooms, search])

  const readyCount = useMemo(
    () => classrooms.filter((classroom) => qrState[classroom.id]?.status === 'ready').length,
    [classrooms, qrState],
  )

  const searchActive = search.trim().length > 0
  const filterActive = searchActive || buildingFilter !== ALL_BUILDINGS

  function clearFilters() {
    setSearch('')
    setBuildingFilter(ALL_BUILDINGS)
  }

  async function downloadQr(classroom: Classroom) {
    const id = classroom.id
    if (downloading[id]) return
    setDownloading((current) => ({ ...current, [id]: true }))

    try {
      const current = qrState[id]
      let url = current?.status === 'ready' ? current.url : ''

      if (!url) {
        const created = await api.getQrCodeObjectUrl(id)
        const previous = urlsRef.current[id]
        if (previous) URL.revokeObjectURL(previous)
        urlsRef.current[id] = created
        setQrState((prev) => ({ ...prev, [id]: { status: 'ready', url: created } }))
        url = created
      }

      const link = document.createElement('a')
      link.href = url
      link.download = `qr-${classroom.name}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()

      setDownloaded((prev) => ({ ...prev, [id]: true }))
      const previousTimer = timersRef.current[id]
      if (previousTimer) clearTimeout(previousTimer)
      timersRef.current[id] = setTimeout(() => {
        setDownloaded((prev) => ({ ...prev, [id]: false }))
        delete timersRef.current[id]
      }, 2200)
    } catch (err) {
      console.error(err)
      toast({
        title: 'No se pudo descargar el QR',
        description: `Inténtalo de nuevo con ${classroom.name}.`,
        variant: 'error',
      })
    } finally {
      setDownloading((current) => ({ ...current, [id]: false }))
    }
  }

  return (
    <RoleGuard route="/qrcodes" roles={['ADMIN', 'TECHNICIAN']}>
      <div className="space-y-6">
        <PageIntro
          className="print-hide"
          title="Códigos QR de espacios"
          description="Descarga o imprime el código de cada aula y laboratorio para abrir su mapa y reportar el activo exacto."
          aside={
            <IntroMetric
              label="Códigos listos"
              value={loading ? '—' : `${readyCount}/${classrooms.length}`}
              hint="QR generados para escaneo"
            />
          }
        />

        {/* Indicación única de uso (reemplaza el texto repetido en cada tarjeta) */}
        <div className="print-hide flex items-start gap-3 rounded-2xl border border-border bg-ink-900/60 px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 text-signal-300">
            <ScanLine className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[13px] leading-relaxed text-fg-muted">
            <span className="font-medium text-fg-soft">Cómo funciona.</span> Escanea el código en la
            puerta del aula para abrir su mapa y seleccionar el activo exacto a reportar.
          </p>
        </div>

        {/* Búsqueda y filtro por edificio */}
        <section className="print-hide space-y-3" aria-label="Búsqueda y filtros de espacios">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="qr-search" className="sr-only">
                Buscar por aula o edificio
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint"
                aria-hidden="true"
              />
              <Input
                id="qr-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por aula o edificio"
                className="pl-10 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
                disabled={loading && classrooms.length === 0}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="focus-ring absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <span aria-live="polite" className="font-mono text-[11px] tabular text-fg-faint">
              {loading
                ? 'Cargando espacios…'
                : filterActive
                  ? `${filtered.length} de ${spaceCount(classrooms.length)}`
                  : spaceCount(classrooms.length)}
            </span>
          </div>

          {buildingNames.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scroll-thin" role="group" aria-label="Filtrar por edificio">
              {[ALL_BUILDINGS, ...buildingNames].map((name) => {
                const active = buildingFilter === name
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBuildingFilter(name)}
                    className={cn(
                      'focus-ring btn-press min-h-9 shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'border-signal/40 bg-signal/10 text-signal-300'
                        : 'border-subtle bg-card text-fg-muted hover:border-fg-faint/40 hover:text-fg',
                    )}
                  >
                    {name === ALL_BUILDINGS ? 'Todos los edificios' : name}
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {loading ? (
          <section
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            aria-busy="true"
            aria-label="Cargando espacios"
          >
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="mx-auto mt-4 aspect-square w-full max-w-[208px] rounded-xl" />
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Skeleton className="h-10 w-full rounded-xl" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                </div>
              </div>
            ))}
          </section>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-danger/25 bg-danger/[0.06] px-4 py-14 text-center"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium text-fg">No se pudieron cargar los espacios</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-fg-muted">
              Revisa la conexión con el servidor e inténtalo de nuevo.
            </p>
            <Button size="sm" onClick={() => loadClassrooms()} className="mt-4">
              Reintentar
            </Button>
          </div>
        ) : classrooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-4 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-subtle bg-ink-800 text-fg-faint">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium text-fg-soft">Aún no hay espacios registrados</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
              Cuando registres aulas o laboratorios, aquí se generarán sus códigos QR automáticamente.
            </p>
            <Link href="/classrooms" className={cn(buttonVariants({ size: 'sm' }), 'mt-4')}>
              Ir a Aulas
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-4 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-subtle bg-ink-800 text-fg-faint">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium text-fg-soft">
              No hay espacios que coincidan con los filtros
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
              Prueba con otro nombre de aula o edificio.
            </p>
            <Button variant="outline" size="sm" onClick={clearFilters} className="mt-4">
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2">
            {filtered.map((classroom, index) => {
              const qr = qrState[classroom.id]
              const isReady = qr?.status === 'ready'
              const isDownloading = Boolean(downloading[classroom.id])
              const wasDownloaded = Boolean(downloaded[classroom.id])

              return (
                <motion.div
                  key={classroom.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03, ease: EASE }}
                  className="min-w-0 break-inside-avoid"
                >
                  <div className="print-card flex h-full flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-semibold leading-tight tracking-tight text-fg print:text-black">
                          {classroom.name}
                        </h2>
                        <p className="mt-1 truncate text-xs text-fg-muted print:text-neutral-700">
                          {classroom.building?.name || 'Sin edificio'} · Piso {classroom.floor}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className="shrink-0 print:border-neutral-300 print:bg-transparent print:text-black"
                      >
                        {roomTypeLabel(classroom.type)}
                      </Badge>
                    </div>

                    <div className="mt-4 flex flex-1 items-center justify-center">
                      {qr?.status === 'ready' ? (
                        <div className="w-full max-w-[208px] rounded-xl border border-border bg-white p-3 print:border-neutral-300">
                          <img
                            src={qr.url}
                            alt={`Código QR de ${classroom.name}`}
                            className="aspect-square w-full object-contain"
                          />
                        </div>
                      ) : qr?.status === 'error' ? (
                        <div
                          role="alert"
                          className="flex aspect-square w-full max-w-[208px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-danger/30 bg-danger/[0.05] p-4 text-center"
                        >
                          <QrCode className="h-8 w-8 text-danger/70" aria-hidden="true" />
                          <p className="text-xs font-medium text-fg-soft">
                            No se pudo generar el QR
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="print-hide"
                            onClick={() => void fetchQr(classroom.id, runIdRef.current)}
                            aria-label={`Reintentar generar el QR de ${classroom.name}`}
                          >
                            Reintentar
                          </Button>
                        </div>
                      ) : (
                        <div
                          role="status"
                          aria-label={`Generando QR de ${classroom.name}`}
                          className="flex aspect-square w-full max-w-[208px] flex-col items-center justify-center gap-2 rounded-xl border border-subtle bg-ink-900/70 p-4 text-center"
                        >
                          <span
                            className="h-5 w-5 animate-spin-slow rounded-full border-2 border-signal/30 border-t-signal"
                            aria-hidden="true"
                          />
                          <p className="text-[11px] text-fg-faint">Generando QR…</p>
                        </div>
                      )}
                    </div>

                    <div className="print-hide mt-4 grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        className="h-10 w-full gap-1.5 px-3 text-xs"
                        disabled={!isReady || isDownloading}
                        onClick={() => downloadQr(classroom)}
                        aria-label={`Descargar PNG del QR de ${classroom.name}`}
                      >
                        {isDownloading ? (
                          <span
                            className="h-3.5 w-3.5 animate-spin-slow rounded-full border-2 border-on-signal/25 border-t-on-signal"
                            aria-hidden="true"
                          />
                        ) : wasDownloaded ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isDownloading ? 'Descargando…' : wasDownloaded ? 'Descargado' : 'Descargar PNG'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-10 w-full gap-1.5 px-3 text-xs"
                        disabled={!isReady}
                        onClick={() => window.print()}
                        aria-label={`Imprimir QR de ${classroom.name}`}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Imprimir
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </section>
        )}
      </div>
    </RoleGuard>
  )
}
