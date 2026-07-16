'use client'

import { memo, useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { Search, UserRound, Wrench } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { useToast } from '@/components/ui/toaster'
import { api, getSessionUser } from '@/lib/api'
import { canManageTickets } from '@/lib/roles'
import { useSocketTickets } from '@/lib/socket'
import { formatDateTime, priorityColor, priorityLabel, statusColor, statusLabel } from '@/lib/utils'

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

const columns: Array<{ key: Ticket['status']; title: string; accent: string }> = [
  { key: 'OPEN', title: 'Abiertos', accent: 'from-amber-50 to-amber-50/50' },
  { key: 'IN_PROGRESS', title: 'En progreso', accent: 'from-warm-50 to-warm-50/50' },
  { key: 'RESOLVED', title: 'Resueltos', accent: 'from-emerald-50 to-emerald-50/50' },
  { key: 'CLOSED', title: 'Cerrados', accent: 'from-stone-100 to-stone-50' },
]

const TicketCard = memo(function TicketCard({ ticket, onClick }: { ticket: Ticket; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-lg border border-border bg-raised p-4 text-left transition hover:-translate-y-0.5 hover:border-warm-300/25 hover:bg-raised"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-stone-800">{ticket.title}</p>
          <p className="mt-1 text-xs text-stone-500">{ticket.classroom?.name} · {ticket.asset?.label}</p>
        </div>
        <Badge className={priorityColor(ticket.priority)}>{priorityLabel(ticket.priority)}</Badge>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-stone-600">{ticket.description}</p>
      <p className="mt-3 text-xs text-stone-400">{formatDateTime(ticket.createdAt)}</p>
    </button>
  )
})

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [search, setSearch] = useState('')
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [technicians, setTechnicians] = useState<TechnicianOption[]>([])
  const [selectedAssignee, setSelectedAssignee] = useState('')
  const [isPending, startTransition] = useTransition()

  const session = getSessionUser()
  const managerMode = session ? canManageTickets(session.role) : false
  const { toast } = useToast()

  useEffect(() => {
    async function load() {
      try {
        const ticketPromise = managerMode ? api.getTickets({ limit: 100 }) : api.getMyTickets()

        if (session?.role === 'ADMIN') {
          const [ticketData, users] = await Promise.all([ticketPromise, api.getUsers()])
          setTickets(ticketData)
          setTechnicians(users.filter((user) => user.role === 'TECHNICIAN'))
          return
        }

        const ticketData = await ticketPromise
        setTickets(ticketData)
      } catch (error) {
        console.error(error)
      }
    }

    load()
  }, [managerMode, session?.role])

  useSocketTickets(
    useCallback((ticket: Ticket) => {
      setTickets((current) => [ticket, ...current])
      toast({ title: 'Nuevo ticket', description: ticket.title, variant: 'info' })
    }, [toast]),
    useCallback((ticket: Ticket) => {
      setTickets((current) => current.map((t) => t.id === ticket.id ? ticket : t))
      setSelectedTicket((current) => current?.id === ticket.id ? ticket : current)
    }, []),
  )

  useEffect(() => {
    setSelectedAssignee(selectedTicket?.assignedTo?.id || '')
  }, [selectedTicket])

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
  }, [])

  async function moveTicket(ticket: Ticket, status: Ticket['status']) {
    if (!managerMode) return

    const payload: Record<string, unknown> = { status }
    if (status === 'IN_PROGRESS' && !ticket.assignedTo && session) {
      payload.assignedToId = session.id
    }

    try {
      const updated = await api.updateTicket(ticket.id, payload) as Ticket
      setTickets((current) => current.map((item) => item.id === ticket.id ? updated : item))
      setSelectedTicket(updated)
      toast({ title: `Ticket ${statusLabel(status)}`, description: `"${ticket.title}" movido a ${statusLabel(status)}.`, variant: 'success' })
    } catch (error) {
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'No se pudo actualizar.', variant: 'error' })
    }
  }

  async function assignTechnician() {
    if (session?.role !== 'ADMIN' || !selectedTicket || !selectedAssignee) return

    try {
      const tech = technicians.find((t) => t.id === selectedAssignee)
      const updated = await api.updateTicket(selectedTicket.id, {
        assignedToId: selectedAssignee,
        status: selectedTicket.status === 'OPEN' ? 'IN_PROGRESS' : selectedTicket.status,
      }) as Ticket

      setTickets((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedTicket(updated)
      toast({ title: 'Técnico asignado', description: `${tech?.name || ''} asignado a "${selectedTicket.title}".`, variant: 'success' })
    } catch (error) {
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'No se pudo asignar.', variant: 'error' })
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

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Incidentes"
        title={managerMode ? 'Tablero vivo de atención y resolución' : 'Seguimiento de tus reportes'}
        description={managerMode ? 'En lugar de una tabla plana, aquí se ve el flujo completo: qué entra, qué ya fue tomado por soporte, qué está resuelto y qué quedó cerrado.' : 'Como estudiante, ves solo tus incidencias y su estado actual. El objetivo aquí es claridad, no ruido administrativo.'}
        aside={
          <div className="space-y-4 lg:max-w-md lg:ml-auto">
            <div className="relative w-full">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
                        <Input value={search} onChange={(e) => handleSearch(e.target.value)} placeholder="Buscar por ticket, aula o activo" className="h-12 rounded-xl border-border bg-raised pl-11 text-stone-800 placeholder:text-stone-500 focus:ring-warm-500" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <IntroMetric label="Abiertos" value={tickets.filter((item) => item.status === 'OPEN').length} />
              <IntroMetric label="En progreso" value={tickets.filter((item) => item.status === 'IN_PROGRESS').length} />
              <IntroMetric label="Resueltos" value={tickets.filter((item) => item.status === 'RESOLVED' || item.status === 'CLOSED').length} />
            </div>
          </div>
        }
      />

      <section className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => {
            const items = filtered.filter((ticket) => ticket.status === column.key)
            return (
              <div key={column.key} className={`rounded-xl border border-border bg-gradient-to-b ${column.accent} p-4`}>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-stone-800">{column.title}</p>
                    <p className="text-xs text-stone-500">{items.length} casos</p>
                  </div>
                  <Badge className={statusColor(column.key)}>{statusLabel(column.key)}</Badge>
                </div>

                <div className="space-y-3">
                  {items.map((ticket) => (
                    <TicketCard
                      key={ticket.id}
                      ticket={ticket}
                      onClick={() => setSelectedTicket(ticket)}
                    />
                  ))}

                  {items.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-stone-400"
                    >
                      Sin incidentes en esta columna.
                    </motion.div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <Card className="rounded-xl border-border bg-card text-stone-800">
          <CardHeader>
            <CardTitle className="text-stone-800">Ficha del incidente</CardTitle>
            <CardDescription className="text-stone-500">{managerMode ? 'Detalle operativo y acciones rápidas' : 'Detalle y estado actual de tu reporte'}</CardDescription>
          </CardHeader>
          <CardContent>
            {selectedTicket ? (
              <div className="space-y-5">
                <div className="rounded-xl border border-border bg-raised p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xl font-semibold text-stone-800 sm:text-2xl">{selectedTicket.title}</p>
                      <p className="mt-2 text-sm text-stone-500">{selectedTicket.classroom?.name} · {selectedTicket.asset?.label}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:block sm:space-y-2">
                      <Badge className={priorityColor(selectedTicket.priority)}>{priorityLabel(selectedTicket.priority)}</Badge>
                      <Badge className={statusColor(selectedTicket.status)}>{statusLabel(selectedTicket.status)}</Badge>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-stone-600">{selectedTicket.description}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                      <UserRound className="h-4 w-4" /> Responsable
                    </div>
                    <p className="mt-3 text-lg font-semibold text-stone-800">{selectedTicket.assignedTo?.name || 'Sin asignar'}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                      <Wrench className="h-4 w-4" /> Registro
                    </div>
                    <p className="mt-3 text-lg font-semibold text-stone-800">{formatDateTime(selectedTicket.createdAt)}</p>
                  </div>
                </div>

                {session?.role === 'ADMIN' && (
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-stone-400">Asignacion tecnica</p>
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                      <select
                        value={selectedAssignee}
                        onChange={(e) => setSelectedAssignee(e.target.value)}
                        className="h-11 w-full rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400"
                      >
                        <option value="">Selecciona un tecnico</option>
                        {technicians.map((technician) => (
                          <option key={technician.id} value={technician.id}>{technician.name}</option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        className="rounded-xl bg-stone-900 px-5 text-white hover:bg-stone-800"
                        disabled={!selectedAssignee}
                        onClick={assignTechnician}
                      >
                        Asignar tecnico
                      </Button>
                    </div>
                  </div>
                )}

                {managerMode ? (
                  <div className="space-y-2">
                    {selectedTicket.status === 'OPEN' && (
                      <Button className="w-full rounded-xl bg-warm-600 hover:bg-warm-500" onClick={() => moveTicket(selectedTicket, 'IN_PROGRESS')}>
                        Tomar incidencia
                      </Button>
                    )}
                    {selectedTicket.status === 'IN_PROGRESS' && (
                      <Button className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500" onClick={() => moveTicket(selectedTicket, 'RESOLVED')}>
                        Marcar como resuelto
                      </Button>
                    )}
                    {selectedTicket.status === 'RESOLVED' && (
                      <Button className="w-full rounded-xl bg-slate-700 hover:bg-slate-600" onClick={() => moveTicket(selectedTicket, 'CLOSED')}>
                        Cerrar incidente
                      </Button>
                    )}
                  </div>
                ) : null}

              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-stone-400"
              >
                Selecciona una tarjeta del tablero para revisar su detalle.
              </motion.div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
