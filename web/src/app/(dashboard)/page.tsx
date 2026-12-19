'use client'

import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, Gauge, RefreshCw, Ticket, Trophy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CardSkeleton, Skeleton } from '@/components/ui/skeleton'
import { api, getSessionUser } from '@/lib/api'
import { canViewAnalytics } from '@/lib/roles'
import { formatCompactNumber, formatDate, formatTimeAgo, priorityColor, priorityLabel, statusColor, statusLabel, cn } from '@/lib/utils'

const TrendChart = dynamic(() => import('@/components/charts/trend-chart').then(m => ({ default: m.TrendChart })), { ssr: false })
const TopAssetsChart = dynamic(() => import('@/components/charts/top-assets-chart').then(m => ({ default: m.TopAssetsChart })), { ssr: false })

interface DashboardState {
  kpis: any | null
  trends: Array<{ name: string; tickets: number; resolved: number }>
  topAssets: Array<{ id: string; label: string; type: string; classroom: string; ticketCount: number }>
  tickets: Array<any>
  loading: boolean
  error: boolean
}

const emptyState: DashboardState = { kpis: null, trends: [], topAssets: [], tickets: [], loading: true, error: false }

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  loading,
  delay,
  reduceMotion,
}: {
  label: string
  value: string | number
  hint: string
  icon: typeof AlertTriangle
  tone: 'signal' | 'ok' | 'danger' | 'info'
  loading: boolean
  delay: number
  reduceMotion: boolean | null
}) {
  const tones = {
    signal: 'border-signal/25 bg-signal/10 text-signal-300',
    ok: 'border-ok/25 bg-ok/10 text-ok',
    danger: 'border-danger/25 bg-danger/10 text-danger',
    info: 'border-info/25 bg-info/10 text-info',
  }
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: [0.23, 1, 0.32, 1] }}
      className="rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-fg-muted">{label}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', tones[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-20" />
      ) : (
        <p className="mt-2.5 font-display text-[32px] font-semibold leading-none tracking-tight text-fg tabular">{value}</p>
      )}
      <p className="mt-2 text-xs text-fg-faint">{hint}</p>
    </motion.div>
  )
}

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>(emptyState)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const reduceMotion = useReducedMotion()
  const session = getSessionUser()
  const analyticsEnabled = session ? canViewAnalytics(session.role) : false
  const firstName = session?.name?.split(' ')[0] || ''

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      if (!analyticsEnabled) {
        const [tickets, leaderboard, classrooms] = await Promise.all([
          api.getMyTickets(), api.getLeaderboard(), api.getClassrooms(),
        ])
        const list = Array.isArray(tickets) ? tickets : []
        const open = list.filter((t) => t.status === 'OPEN').length
        const inProgress = list.filter((t) => t.status === 'IN_PROGRESS').length
        const resolved = list.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length

        const sorted = [...list].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        const trendsMap = sorted.reduce<Record<string, { name: string; tickets: number; resolved: number }>>((acc, t) => {
          const date = new Date(t.createdAt)
          const key = date.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit' })
          if (!acc[key]) acc[key] = { name: key, tickets: 0, resolved: 0 }
          acc[key].tickets += 1
          if (t.status === 'RESOLVED' || t.status === 'CLOSED') acc[key].resolved += 1
          return acc
        }, {})

        const topAssets = Object.values(
          list.reduce<Record<string, { id: string; label: string; type: string; classroom: string; ticketCount: number }>>((acc, t) => {
            const aid = t.asset?.id || t.id
            if (!acc[aid]) acc[aid] = { id: aid, label: t.asset?.label || 'Activo', type: t.asset?.type || 'OTHER', classroom: t.classroom?.name || 'Sin aula', ticketCount: 0 }
            acc[aid].ticketCount += 1
            return acc
          }, {}),
        ).sort((a, b) => b.ticketCount - a.ticketCount)

        const myRank = leaderboard.find((e) => e.email === session?.email)?.rank || '—'
        setState({
          kpis: {
            activeTickets: open + inProgress,
            resolvedTickets: resolved,
            avgResolutionTime: `${list.length ? Math.round((resolved / list.length) * 100) : 0}%`,
            urgentPending: list.filter((t) => t.priority === 'CRITICAL' && t.status !== 'CLOSED').length,
            myRank,
          },
          trends: Object.values(trendsMap).slice(-14),
          topAssets,
          tickets: [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6),
          loading: false,
          error: false,
        })
      } else {
        const [kpis, trends, topAssets, tickets] = await Promise.all([
          api.getKpis(), api.getTrends(), api.getTopAssets(), api.getTickets({ limit: 6 }),
        ])
        setState({
          kpis,
          trends: (trends || []).map((i: any) => ({ name: i.name, tickets: i.tickets ?? i.total ?? 0, resolved: i.resolved ?? 0 })),
          topAssets: topAssets || [],
          tickets: tickets || [],
          loading: false,
          error: false,
        })
      }
      setUpdatedAt(new Date())
    } catch (e) {
      console.error(e)
      setState((prev) => ({ ...prev, loading: false, error: true }))
    } finally {
      setRefreshing(false)
    }
  }, [analyticsEnabled, session?.email])

  useEffect(() => {
    load()
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      load()
    }, 45000)
    return () => clearInterval(timer)
  }, [load])

  return (
    <div className="space-y-6">
      {/* Encabezado del panel */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-semibold leading-[1.1] tracking-tight text-fg sm:text-[32px]">
            {analyticsEnabled ? 'Estado de la infraestructura.' : 'Tus reportes y su avance.'}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-fg-muted">
            {analyticsEnabled
              ? 'Qué falla, dónde ocurre y qué tan rápido se atiende en la FIC.'
              : 'Revisa el estado de tus incidencias y los activos que más reportas.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
              {updatedAt ? `Actualizado ${formatTimeAgo(updatedAt)}` : 'Cargando…'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing || state.loading}
            className="focus-ring btn-press inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium text-fg-soft transition-colors hover:border-white/15 hover:bg-raised disabled:opacity-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin-slow')} aria-hidden="true" />
            Actualizar
          </button>
        </div>
      </section>

      {state.error && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-fg-soft">No se pudieron actualizar los datos del panel.</p>
          <button
            type="button"
            onClick={() => load()}
            className="focus-ring self-start text-xs font-semibold text-signal-300 hover:underline sm:self-auto"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Métricas */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores principales">
        {state.loading && [0, 1, 2, 3].map((item) => <CardSkeleton key={item} />)}
        {!state.loading && analyticsEnabled && (
          <>
            <MetricCard label="Tickets activos" value={state.kpis?.activeTickets ?? 0} hint="Abiertos + en progreso" icon={AlertTriangle} tone="signal" loading={false} delay={0} reduceMotion={reduceMotion} />
            <MetricCard label="Resueltos" value={state.kpis?.resolvedTickets ?? state.kpis?.resolvedToday ?? 0} hint="Cerrados o resueltos" icon={CheckCircle2} tone="ok" loading={false} delay={0.05} reduceMotion={reduceMotion} />
            <MetricCard label="Tiempo medio de cierre" value={state.kpis?.avgResolutionTime ?? '—'} hint="Promedio de resolución" icon={Clock3} tone="info" loading={false} delay={0.1} reduceMotion={reduceMotion} />
            <MetricCard label="Críticos pendientes" value={state.kpis?.urgentPending ?? 0} hint="Requieren atención inmediata" icon={Gauge} tone="danger" loading={false} delay={0.15} reduceMotion={reduceMotion} />
          </>
        )}
        {!state.loading && !analyticsEnabled && (
          <>
            <MetricCard label="Reportes activos" value={state.kpis?.activeTickets ?? 0} hint="Abiertos o en progreso" icon={AlertTriangle} tone="signal" loading={false} delay={0} reduceMotion={reduceMotion} />
            <MetricCard label="Resueltos" value={state.kpis?.resolvedTickets ?? 0} hint="Cerrados o resueltos" icon={CheckCircle2} tone="ok" loading={false} delay={0.05} reduceMotion={reduceMotion} />
            <MetricCard label="Críticos pendientes" value={state.kpis?.urgentPending ?? 0} hint="Alta urgencia" icon={Gauge} tone="danger" loading={false} delay={0.1} reduceMotion={reduceMotion} />
            <MetricCard label="Tu puesto en el ranking" value={state.kpis?.myRank ?? '—'} hint="Según tus puntos acumulados" icon={Trophy} tone="info" loading={false} delay={0.15} reduceMotion={reduceMotion} />
          </>
        )}
      </section>

      {/* Gráficos */}
      <section className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{analyticsEnabled ? 'Actividad de incidentes' : 'Tus reportes en el tiempo'}</CardTitle>
              <CardDescription>{analyticsEnabled ? 'Reportados y resueltos en el periodo reciente' : 'Evolución de tus reportes'}</CardDescription>
            </div>
            <Badge variant="secondary" className="mt-0.5 shrink-0 font-mono">Resumen</Badge>
          </CardHeader>
          <CardContent>
            {state.loading ? <Skeleton className="h-[280px] w-full" /> : <TrendChart data={state.trends} />}
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{analyticsEnabled ? 'Activos que más fallan' : 'Tus activos más reportados'}</CardTitle>
              <CardDescription>{analyticsEnabled ? 'Activos que concentran más tickets en la FIC' : 'Según tus incidencias registradas'}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {state.loading ? (
              <div className="space-y-4">
                {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-9 w-full" />)}
              </div>
            ) : (
              <TopAssetsChart data={state.topAssets} />
            )}
          </CardContent>
        </Card>
      </section>

      {/* Tabla de incidentes recientes */}
      <Card className="min-w-0">
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>{analyticsEnabled ? 'Incidentes recientes' : 'Tus últimos reportes'}</CardTitle>
            <CardDescription>{analyticsEnabled ? 'Últimos tickets registrados en el sistema' : 'Tus incidentes más recientes'}</CardDescription>
          </div>
          <Link
            href="/tickets"
            className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-signal-300 transition-colors hover:bg-signal/10"
          >
            Ver todos <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {state.loading ? (
            <div className="space-y-3 px-5 pb-5">
              {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-12 w-full" />)}
            </div>
          ) : state.tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.07] bg-ink-800 text-fg-faint">
                <Ticket className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-fg-soft">Aún no hay reportes</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
                Cuando registres una incidencia en un aula o laboratorio aparecerá aquí.
              </p>
              <Link
                href="/classrooms"
                className="btn-press focus-ring mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-signal px-3.5 text-xs font-semibold text-ink-950 hover:bg-signal-400"
              >
                Reportar incidencia
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-2 p-4 md:hidden">
                {state.tickets.map((ticket) => (
                  <div key={ticket.id} className="rounded-xl border border-white/[0.06] bg-ink-900/70 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">{ticket.title}</p>
                        <p className="mt-1 truncate text-xs text-fg-muted">{ticket.classroom?.name || 'Sin aula'}</p>
                      </div>
                      <Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-fg-faint">
                      <Badge className={priorityColor(ticket.priority)}>{priorityLabel(ticket.priority)}</Badge>
                      <span className="font-mono">{formatDate(ticket.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Incidente</TableHead>
                      <TableHead>Ubicación</TableHead>
                      <TableHead>Prioridad</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Registrado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {state.tickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell>
                          <p className="max-w-[280px] truncate text-[13px] font-medium text-fg">{ticket.title}</p>
                          {ticket.asset?.label ? <p className="mt-0.5 truncate text-[11px] text-fg-faint">{ticket.asset.label}</p> : null}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-[13px] text-fg-muted">{ticket.classroom?.name || '—'}</TableCell>
                        <TableCell><Badge className={priorityColor(ticket.priority)}>{priorityLabel(ticket.priority)}</Badge></TableCell>
                        <TableCell><Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge></TableCell>
                        <TableCell className="text-right font-mono text-[11px] text-fg-faint">{formatDate(ticket.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {analyticsEnabled && !state.loading && state.kpis && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-[11px] text-fg-faint">
          <span className="font-mono uppercase tracking-[0.1em]">Inventario</span>
          <span><strong className="font-semibold text-fg-soft tabular">{formatCompactNumber(state.kpis.totalAssets ?? 0)}</strong> activos registrados</span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-white/10 sm:block" />
          <span><strong className="font-semibold text-fg-soft tabular">{formatCompactNumber(state.kpis.totalUsers ?? 0)}</strong> usuarios con acceso</span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-white/10 sm:block" />
          <span>Cobertura operativa <strong className="font-semibold text-fg-soft tabular">{state.kpis.coverageRate ?? '—'}%</strong></span>
        </div>
      )}
    </div>
  )
}
