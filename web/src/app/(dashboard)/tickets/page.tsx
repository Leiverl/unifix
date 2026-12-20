'use client'

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Lock,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Ticket as TicketIcon,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/input'
import { PageIntro } from '@/components/ui/page-intro'
import { Skeleton, TicketCardSkeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { api, getSessionUser } from '@/lib/api'
import { canManageTickets } from '@/lib/roles'
import {
  cn,
  formatDate,
  formatDateTime,
  formatTimeAgo,
  priorityColor,
  priorityLabel,
  statusColor,
  statusLabel,
} from '@/lib/utils'

interface Ticket {
  id: string
  title: string
  description: string
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  classroom: { name: string }
  asset: { label: string }
  createdAt: string
  assignedTo: { id?: string; name: string } | null
}

interface TechnicianOption {
  id: string
  name: string
  email: string
}

const EASE = [0.23, 1, 0.32, 1] as const

const columns: Array<{ key: Ticket['status']; title: string; dot: string }> = [
  { key: 'OPEN', title: 'Abiertos', dot: 'bg-signal' },
  { key: 'IN_PROGRESS', title: 'En progreso', dot: 'bg-info' },
  { key: 'RESOLVED', title: 'Resueltos', dot: 'bg-ok' },
  { key: 'CLOSED', title: 'Cerrados', dot: 'bg-fg-faint' },
]

function incidentCount(count: number) {
  return count === 1 ? '1 incidente' : `${count} incidentes`
}

const TicketCard = memo(function TicketCard({
  ticket,
  selected,
  canDrag,
  dragging,
  onSelect,
  onDragStart,
  onDragEnd,
}: {
  ticket: Ticket
  selected: boolean
  canDrag: boolean
  dragging: boolean
  onSelect: (ticket: Ticket) => void
  onDragStart: (ticket: Ticket, event: DragEvent<HTMLButtonElement>) => void
  onDragEnd: () => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(ticket)}
      aria-pressed={selected}
      draggable={canDrag}
      onDragStart={canDrag ? (event) => onDragStart(ticket, event) : undefined}
      onDragEnd={canDrag ? onDragEnd : undefined}
      className={cn(
        'focus-ring group block w-full rounded-xl border bg-card p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out-expo',
        selected
          ? 'border-signal/50 ring-2 ring-signal/60 ring-offset-2 ring-offset-ink-950'
          : 'border-subtle hover:-translate-y-0.5 hover:border-fg-faint/40 hover:bg-raised',
        dragging && 'opacity-45',
        canDrag && 'cursor-grab active:cursor-grabbing',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge className={cn(priorityColor(ticket.priority), 'text-[10px]')}>
          {priorityLabel(ticket.priority)}
        </Badge>
        <span className="shrink-0 font-mono text-[10px] tabular text-fg-faint">
          {formatDate(ticket.createdAt)}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-fg">
        {ticket.title}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-muted">
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin className="h-3 w-3 shrink-0 text-fg-faint" aria-hidden="true" />
          <span className="truncate">{ticket.classroom?.name || 'Sin aula'}</span>
        </span>
        {ticket.asset?.label ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <Wrench className="h-3 w-3 shrink-0 text-fg-faint" aria-hidden="true" />
            <span className="truncate">{ticket.asset.label}</span>
          </span>
        ) : null}
      </div>

      {ticket.description ? (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-fg-muted">
          {ticket.description}
        </p>
      ) : null}

      {ticket.assignedTo?.name ? (
        <div className="mt-3 flex items-center gap-1.5 border-t border-subtle pt-2.5 text-[11px] text-fg-soft">
          <UserRound className="h-3 w-3 shrink-0 text-fg-faint" aria-hidden="true" />
          <span className="truncate">{ticket.assignedTo.name}</span>
        </div>
      ) : null}
    </button>
  )
})

function Spinner({ dark = true }: { dark?: boolean }) {
  return (
    <span
      className={cn(
        'h-4 w-4 animate-spin-slow rounded-full border-2',
        dark ? 'border-on-signal/25 border-t-on-signal' : 'border-border border-t-fg',
      )}
      aria-hidden="true"
    />
  )
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [technicians, setTechnicians] = useState<TechnicianOption[]>([])
  const [selectedAssignee, setSelectedAssignee] = useState('')
  const [pendingAction, setPendingAction] = useState<'move' | 'assign' | null>(null)
  const [mobileStatus, setMobileStatus] = useState<Ticket['status']>('OPEN')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<Ticket['status'] | null>(null)

  const detailRef = useRef<HTMLElement>(null)
  const mobileInitialized = useRef(false)
  const savedScrollY = useRef(0)
  const reduceMotion = useReducedMotion()

  const session = getSessionUser()
  const managerMode = session ? canManageTickets(session.role) : false
  const { toast } = useToast()

  const applyTickets = useCallback((ticketData: Ticket[]) => {
    const list = Array.isArray(ticketData) ? ticketData : []
    setTickets(list)
    setSelectedTicket((current) => (current ? list.find((t) => t.id === current.id) || current : current))

    if (!mobileInitialized.current) {
      mobileInitialized.current = true
      if (list.length > 0 && !list.some((t) => t.status === 'OPEN')) {
        const first = columns
          .map((column) => list.find((t) => t.status === column.key))
          .find(Boolean)
        if (first) setMobileStatus(first.status)
      }
    }
  }, [])

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        const ticketPromise = managerMode ? api.getTickets({ limit: 100 }) : api.getMyTickets()

        if (session?.role === 'ADMIN') {
          const [ticketData, users] = await Promise.all([ticketPromise, api.getUsers()])
          applyTickets(ticketData)
          setTechnicians(users.filter((user) => user.role === 'TECHNICIAN'))
        } else {
          const ticketData = await ticketPromise
          applyTickets(ticketData)
        }

        setError(false)
        setUpdatedAt(new Date())
      } catch (err) {
        console.error(err)
        setError(true)
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [applyTickets, managerMode, session?.role],
  )

  useEffect(() => {
    load()
    // Polling cada 20 s (Amplify Gen 3 no soporta WebSockets)
    const timer = setInterval(() => load(true), 20000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    setSelectedAssignee(selectedTicket?.assignedTo?.id || '')
  }, [selectedTicket])

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
  }, [])

  const handleSelect = useCallback(
    (ticket: Ticket) => {
      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1279px)').matches) {
        savedScrollY.current = window.scrollY
      }
      setSelectedTicket(ticket)
      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1279px)').matches) {
        window.requestAnimationFrame(() => {
          detailRef.current?.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'start',
          })
        })
      }
    },
    [reduceMotion],
  )

  const handleCloseDetail = useCallback(() => {
    setSelectedTicket(null)
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1279px)').matches) {
      window.setTimeout(() => {
        window.scrollTo({ top: savedScrollY.current, behavior: reduceMotion ? 'auto' : 'smooth' })
      }, 60)
    }
  }, [reduceMotion])

  async function handleRefresh() {
    setRefreshing(true)
    try {
      await load(true)
    } finally {
      setRefreshing(false)
    }
  }

  async function moveTicket(ticket: Ticket, status: Ticket['status']) {
    if (!managerMode || pendingAction) return

    setPendingAction('move')
    const payload: Record<string, unknown> = { status }
    if (status === 'IN_PROGRESS' && !ticket.assignedTo && session) {
      payload.assignedToId = session.id
    }

    try {
      const updated = (await api.updateTicket(ticket.id, payload)) as Ticket
      setTickets((current) => current.map((item) => (item.id === ticket.id ? updated : item)))
      setSelectedTicket(updated)
      toast({
        title: 'Incidente actualizado',
        description: `"${ticket.title}" pasó a ${statusLabel(status).toLowerCase()}.`,
        variant: 'success',
      })
    } catch (err) {
      toast({
        title: 'No se pudo actualizar',
        description: err instanceof Error ? err.message : 'Inténtalo de nuevo en unos segundos.',
        variant: 'error',
      })
    } finally {
      setPendingAction(null)
    }
  }

  async function assignTechnician() {
    if (session?.role !== 'ADMIN' || !selectedTicket || !selectedAssignee || pendingAction) return

    setPendingAction('assign')
    try {
      const tech = technicians.find((t) => t.id === selectedAssignee)
      const updated = (await api.updateTicket(selectedTicket.id, {
        assignedToId: selectedAssignee,
        status: selectedTicket.status === 'OPEN' ? 'IN_PROGRESS' : selectedTicket.status,
      })) as Ticket

      setTickets((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setSelectedTicket(updated)
      toast({
        title: 'Técnico asignado',
        description: `${tech?.name || 'Técnico'} asignado a "${selectedTicket.title}".`,
        variant: 'success',
      })
    } catch (err) {
      toast({
        title: 'No se pudo asignar',
        description: err instanceof Error ? err.message : 'Inténtalo de nuevo en unos segundos.',
        variant: 'error',
      })
    } finally {
      setPendingAction(null)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return tickets
    return tickets.filter((ticket) =>
      [ticket.title, ticket.description, ticket.classroom?.name, ticket.asset?.label]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(q)),
    )
  }, [search, tickets])

  const totals = useMemo(
    () => ({
      OPEN: tickets.filter((t) => t.status === 'OPEN').length,
      IN_PROGRESS: tickets.filter((t) => t.status === 'IN_PROGRESS').length,
      DONE: tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length,
    }),
    [tickets],
  )

  const mobileItems = useMemo(
    () => filtered.filter((ticket) => ticket.status === mobileStatus),
    [filtered, mobileStatus],
  )

  const hasInitialData = tickets.length > 0

  const handleDragStart = useCallback((ticket: Ticket, event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData('text/plain', ticket.id)
    event.dataTransfer.effectAllowed = 'move'
    setDraggingId(ticket.id)
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggingId(null)
    setDragOverStatus(null)
  }, [])

  function handleDragOver(event: DragEvent<HTMLDivElement>, status: Ticket['status']) {
    if (!managerMode || !draggingId) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dragOverStatus !== status) setDragOverStatus(status)
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>, status: Ticket['status']) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setDragOverStatus((current) => (current === status ? null : current))
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, status: Ticket['status']) {
    event.preventDefault()
    setDragOverStatus(null)
    const id = event.dataTransfer.getData('text/plain') || draggingId
    setDraggingId(null)
    if (!managerMode || !id) return
    const ticket = tickets.find((t) => t.id === id)
    if (!ticket || ticket.status === status) return
    moveTicket(ticket, status)
  }

  const searchActive = search.trim().length > 0

  return (
    <div className="space-y-6">
      <PageIntro
        title={managerMode ? 'Incidentes' : 'Tus reportes'}
        description={
          managerMode
            ? 'Arrastra las tarjetas entre etapas o abre un incidente para asignarlo y darle seguimiento.'
            : 'Consulta el estado de las incidencias que registraste en aulas y laboratorios.'
        }
        aside={
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                {updatedAt ? `Actualizado ${formatTimeAgo(updatedAt)}` : loading ? 'Cargando…' : 'Sin actualizar'}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="h-9 gap-2 text-xs"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin-slow')} aria-hidden="true" />
              Actualizar
            </Button>
          </div>
        }
      />

      {/* Búsqueda y resumen por etapa */}
      <section aria-label="Búsqueda y resumen de incidentes" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="ticket-search" className="sr-only">
              Buscar incidentes
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint"
              aria-hidden="true"
            />
            <Input
              id="ticket-search"
              type="search"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Buscar por título, aula o activo"
              className="pl-10 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
              disabled={loading && !hasInitialData}
            />
            {search ? (
              <button
                type="button"
                onClick={() => handleSearch('')}
                aria-label="Limpiar búsqueda"
                className="focus-ring absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span aria-live="polite" className="font-mono text-[11px] tabular text-fg-faint">
              {loading && !hasInitialData
                ? 'Cargando…'
                : searchActive
                  ? `${filtered.length} de ${incidentCount(tickets.length)}`
                  : incidentCount(tickets.length)}
            </span>
            <div className="hidden items-center gap-4 md:flex" aria-label="Resumen por etapa">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-fg-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
                Abiertos
                <strong className="font-mono font-semibold text-fg-soft tabular">{totals.OPEN}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-fg-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-info" aria-hidden="true" />
                En progreso
                <strong className="font-mono font-semibold text-fg-soft tabular">{totals.IN_PROGRESS}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-fg-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
                Resueltos y cerrados
                <strong className="font-mono font-semibold text-fg-soft tabular">{totals.DONE}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Colapso móvil: pestañas por etapa (en escritorio se muestran las 4 columnas) */}
        {!loading && (
          <div
            className="grid grid-cols-2 gap-2 md:hidden"
            role="group"
            aria-label="Etapas del incidente"
          >
            {columns.map((column) => {
              const count = filtered.filter((ticket) => ticket.status === column.key).length
              const active = mobileStatus === column.key
              return (
                <button
                  key={column.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMobileStatus(column.key)}
                  className={cn(
                    'focus-ring btn-press inline-flex min-h-10 w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-signal/40 bg-signal/10 text-signal-300'
                      : 'border-subtle bg-card text-fg-muted hover:border-fg-faint/40 hover:text-fg',
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', column.dot)} aria-hidden="true" />
                  <span className="truncate">{column.title}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px] tabular">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {error && hasInitialData && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-fg-soft">
            No se pudieron actualizar los incidentes. Se muestran los últimos datos disponibles.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => load(false)}
            className="self-start text-signal-300 hover:bg-signal/10 hover:text-signal-300 sm:self-auto"
          >
            Reintentar
          </Button>
        </div>
      )}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="min-w-0">
          {loading && !hasInitialData ? (
            <div aria-busy="true" aria-label="Cargando incidentes">
              <div className="space-y-2.5 md:hidden">
                {[0, 1, 2].map((item) => (
                  <TicketCardSkeleton key={item} />
                ))}
              </div>
              <div className="hidden md:block xl:overflow-x-auto xl:pb-2 scroll-thin">
                <div className="grid gap-3 md:grid-cols-2 xl:min-w-[760px] xl:grid-cols-4">
                  {columns.map((column) => (
                    <div key={column.key} className="rounded-2xl border border-border bg-ink-900/50 p-3">
                      <div className="flex items-center justify-between gap-2 px-1 pb-1">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-2 w-2 rounded-full opacity-60', column.dot)} aria-hidden="true" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                        <Skeleton className="h-4 w-6 rounded-full" />
                      </div>
                      <div className="mt-2 space-y-2.5">
                        <TicketCardSkeleton />
                        <TicketCardSkeleton />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : error && !hasInitialData ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-danger/25 bg-danger/[0.06] px-4 py-14 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-fg">No se pudieron cargar los incidentes</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-fg-muted">
                Revisa la conexión con el servidor e inténtalo de nuevo.
              </p>
              <Button size="sm" onClick={() => load(false)} className="mt-4">
                Reintentar
              </Button>
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-4 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-subtle bg-ink-800 text-fg-faint">
                <TicketIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-fg-soft">
                {managerMode ? 'Aún no hay incidentes registrados' : 'Aún no has reportado incidencias'}
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
                {managerMode
                  ? 'Cuando se reporte una falla en un aula o laboratorio aparecerá en este tablero.'
                  : 'Cuando registres una incidencia en un aula o laboratorio podrás seguir su avance aquí.'}
              </p>
              <Link href="/classrooms" className={cn(buttonVariants({ size: 'sm' }), 'mt-4')}>
                Ir a Aulas
              </Link>
            </div>
          ) : (
            <>
              {filtered.length === 0 && (
                <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-ink-900/50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-fg-muted">
                    No hay incidentes que coincidan con la búsqueda.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSearch('')}
                    className="self-start sm:self-auto"
                  >
                    Limpiar búsqueda
                  </Button>
                </div>
              )}

              {/* Móvil: una sola etapa a la vez */}
              <div className="space-y-2.5 md:hidden">
                {mobileItems.map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    selected={selectedTicket?.id === ticket.id}
                    canDrag={false}
                    dragging={false}
                    onSelect={handleSelect}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  />
                ))}
                {mobileItems.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-border bg-ink-900/40 px-4 py-10 text-center text-sm text-fg-muted">
                    Sin incidentes en esta etapa
                  </div>
                )}
              </div>

              {/* Escritorio: tablero de 4 columnas con arrastrar y soltar */}
              <div className="hidden md:block xl:overflow-x-auto xl:pb-2 scroll-thin">
                <div className="grid gap-3 md:grid-cols-2 xl:min-w-[760px] xl:grid-cols-4">
                  {columns.map((column) => {
                    const items = filtered.filter((ticket) => ticket.status === column.key)
                    const isDropTarget = dragOverStatus === column.key && draggingId !== null
                    return (
                      <div
                        key={column.key}
                        onDragOver={managerMode ? (event) => handleDragOver(event, column.key) : undefined}
                        onDragLeave={managerMode ? (event) => handleDragLeave(event, column.key) : undefined}
                        onDrop={managerMode ? (event) => handleDrop(event, column.key) : undefined}
                        className={cn(
                          'min-w-0 rounded-2xl border border-border bg-ink-900/50 p-3 transition-colors duration-150',
                          isDropTarget && 'border-signal/50 bg-signal/[0.05] ring-2 ring-signal/40',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 px-1 pb-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={cn('h-2 w-2 shrink-0 rounded-full', column.dot)} aria-hidden="true" />
                            <h2 className="truncate text-[13px] font-semibold text-fg-soft">{column.title}</h2>
                          </div>
                          <span className="shrink-0 rounded-full border border-subtle bg-hover px-2 py-0.5 font-mono text-[10px] tabular text-fg-muted">
                            {items.length}
                          </span>
                        </div>

                        <div className="mt-2 space-y-2.5">
                          {items.map((ticket) => (
                            <TicketCard
                              key={ticket.id}
                              ticket={ticket}
                              selected={selectedTicket?.id === ticket.id}
                              canDrag={managerMode}
                              dragging={draggingId === ticket.id}
                              onSelect={handleSelect}
                              onDragStart={handleDragStart}
                              onDragEnd={handleDragEnd}
                            />
                          ))}
                          {items.length === 0 && (
                            <div className="rounded-xl border border-dashed border-subtle px-3 py-8 text-center text-xs text-fg-faint">
                              Sin incidentes en esta etapa
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Panel de detalle: lateral fijo en xl, debajo del tablero en pantallas menores */}
        <aside ref={detailRef} className="min-w-0 scroll-mt-20 xl:sticky xl:top-[76px]">
          <Card className="scroll-thin xl:max-h-[calc(100dvh-96px)] xl:overflow-y-auto">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle>Detalle del incidente</CardTitle>
                <CardDescription>
                  {managerMode
                    ? 'Información, asignación y acciones disponibles.'
                    : 'Información y avance de tu reporte.'}
                </CardDescription>
              </div>
              {selectedTicket && (
                <button
                  type="button"
                  onClick={handleCloseDetail}
                  aria-label="Cerrar detalle"
                  className="focus-ring -mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </CardHeader>
            <CardContent>
              {loading && !hasInitialData ? (
                <div className="space-y-4" aria-hidden="true">
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-5/6" />
                  <div className="grid grid-cols-2 gap-2.5">
                    {[0, 1, 2, 3].map((item) => (
                      <Skeleton key={item} className="h-16 w-full rounded-xl" />
                    ))}
                  </div>
                </div>
              ) : selectedTicket ? (
                <motion.div
                  key={selectedTicket.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="space-y-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={statusColor(selectedTicket.status)}>
                        {statusLabel(selectedTicket.status)}
                      </Badge>
                      <Badge className={priorityColor(selectedTicket.priority)}>
                        {priorityLabel(selectedTicket.priority)}
                      </Badge>
                      <span className="ml-auto font-mono text-[10px] text-fg-faint">
                        #{selectedTicket.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-semibold leading-tight tracking-tight text-fg">
                      {selectedTicket.title}
                    </h3>
                    {selectedTicket.description ? (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-fg-soft">
                        {selectedTicket.description}
                      </p>
                    ) : null}
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5">
                    <div className="min-w-0 rounded-xl border border-subtle bg-ink-900/70 p-3">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                        <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Responsable
                      </dt>
                      <dd className="mt-1.5 truncate text-[13px] font-medium text-fg-soft">
                        {selectedTicket.assignedTo?.name || 'Sin asignar'}
                      </dd>
                    </div>
                    <div className="min-w-0 rounded-xl border border-subtle bg-ink-900/70 p-3">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Aula
                      </dt>
                      <dd className="mt-1.5 truncate text-[13px] font-medium text-fg-soft">
                        {selectedTicket.classroom?.name || 'Sin aula'}
                      </dd>
                    </div>
                    <div className="min-w-0 rounded-xl border border-subtle bg-ink-900/70 p-3">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                        <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Activo
                      </dt>
                      <dd className="mt-1.5 truncate text-[13px] font-medium text-fg-soft">
                        {selectedTicket.asset?.label || 'Sin activo'}
                      </dd>
                    </div>
                    <div className="min-w-0 rounded-xl border border-subtle bg-ink-900/70 p-3">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                        <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Registrado
                      </dt>
                      <dd className="mt-1.5 font-mono text-[11px] tabular text-fg-soft">
                        {formatDateTime(selectedTicket.createdAt)}
                      </dd>
                    </div>
                  </dl>

                  {session?.role === 'ADMIN' && (
                    <div className="rounded-xl border border-subtle bg-ink-900/70 p-4">
                      <label
                        htmlFor="assign-technician"
                        className="block text-xs font-medium text-fg-soft"
                      >
                        Asignación técnica
                      </label>
                      <p className="mt-1 text-[11px] leading-relaxed text-fg-faint">
                        Elige al técnico responsable. Si el incidente está abierto, pasará a en progreso.
                      </p>
                      <div className="mt-3 space-y-2.5">
                        <Select
                          id="assign-technician"
                          value={selectedAssignee}
                          onChange={(e) => setSelectedAssignee(e.target.value)}
                          disabled={pendingAction !== null}
                        >
                          <option value="">Selecciona un técnico</option>
                          {technicians.map((technician) => (
                            <option key={technician.id} value={technician.id}>
                              {technician.name}
                            </option>
                          ))}
                        </Select>
                        <Button
                          className="w-full"
                          disabled={!selectedAssignee || pendingAction !== null}
                          onClick={assignTechnician}
                        >
                          {pendingAction === 'assign' ? (
                            <>
                              <Spinner />
                              Asignando…
                            </>
                          ) : (
                            'Asignar técnico'
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {managerMode ? (
                    <div className="space-y-2">
                      {selectedTicket.status === 'OPEN' && (
                        <Button
                          className="w-full"
                          disabled={pendingAction !== null}
                          onClick={() => moveTicket(selectedTicket, 'IN_PROGRESS')}
                        >
                          {pendingAction === 'move' ? (
                            <>
                              <Spinner />
                              Actualizando…
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4" aria-hidden="true" />
                              Tomar incidencia
                            </>
                          )}
                        </Button>
                      )}
                      {selectedTicket.status === 'IN_PROGRESS' && (
                        <Button
                          className="w-full bg-ok text-on-ok hover:bg-ok/90"
                          disabled={pendingAction !== null}
                          onClick={() => moveTicket(selectedTicket, 'RESOLVED')}
                        >
                          {pendingAction === 'move' ? (
                            <>
                              <Spinner />
                              Actualizando…
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              Marcar como resuelto
                            </>
                          )}
                        </Button>
                      )}
                      {selectedTicket.status === 'RESOLVED' && (
                        <Button
                          variant="secondary"
                          className="w-full"
                          disabled={pendingAction !== null}
                          onClick={() => moveTicket(selectedTicket, 'CLOSED')}
                        >
                          {pendingAction === 'move' ? (
                            <>
                              <Spinner dark={false} />
                              Actualizando…
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4" aria-hidden="true" />
                              Cerrar incidente
                            </>
                          )}
                        </Button>
                      )}
                      {selectedTicket.status === 'CLOSED' && (
                        <p className="rounded-xl border border-subtle bg-ink-900/70 px-3 py-2.5 text-center text-xs text-fg-muted">
                          Este incidente está cerrado y no admite más cambios.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-xl border border-info/20 bg-info/[0.06] px-3.5 py-3 text-xs leading-relaxed text-fg-soft">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
                      <p>
                        Vista de solo lectura. El equipo técnico es quien actualiza el estado de tus reportes.
                      </p>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-12 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-subtle bg-ink-800 text-fg-faint">
                    <TicketIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-fg-soft">Ningún incidente seleccionado</p>
                  <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-fg-muted">
                    Elige una tarjeta del tablero para revisar su detalle y las acciones disponibles.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </section>
    </div>
  )
}
