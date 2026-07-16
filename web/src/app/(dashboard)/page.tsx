'use client'

import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { AlertTriangle, CheckCircle2, Clock3, Gauge } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api, getSessionUser } from '@/lib/api'
import { canViewAnalytics } from '@/lib/roles'
import { formatDate, formatCompactNumber, priorityColor, priorityLabel, roomTypeLabel, statusColor, statusLabel, cn } from '@/lib/utils'

const TrendChart = dynamic(() => import('@/components/charts/trend-chart').then(m => ({ default: m.TrendChart })), { ssr: false })
const TopAssetsChart = dynamic(() => import('@/components/charts/top-assets-chart').then(m => ({ default: m.TopAssetsChart })), { ssr: false })

interface DashboardState {
  kpis: any | null
  trends: Array<{ name: string; tickets: number; resolved: number }>
  topAssets: Array<{ id: string; label: string; type: string; classroom: string; ticketCount: number }>
  tickets: Array<any>
  loading: boolean
}

const Metric = memo(function Metric({ label, value, hint, icon: Icon, color, border }: { label: string; value: string | number; hint: string; icon: typeof AlertTriangle; color: string; border: string }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-4 border-l-[3px]', border)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-stone-400 font-medium">{label}</p>
          <p className="mt-2 text-2xl font-bold text-stone-800">{value}</p>
          <p className="mt-0.5 text-[11px] text-stone-400 truncate">{hint}</p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${color}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
})

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>({
    kpis: null, trends: [], topAssets: [], tickets: [], loading: true,
  })
  const session = getSessionUser()
  const analyticsEnabled = session ? canViewAnalytics(session.role) : false

  useEffect(() => {
    async function load() {
      try {
        if (!analyticsEnabled) {
          const [tickets, leaderboard, classrooms] = await Promise.all([
            api.getMyTickets(), api.getLeaderboard(), api.getClassrooms(),
          ])
          const open = tickets.filter((t) => t.status === 'OPEN').length
          const inProgress = tickets.filter((t) => t.status === 'IN_PROGRESS').length
          const resolved = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length
          const trendsMap = tickets.reduce<Record<string, { name: string; tickets: number; resolved: number }>>((acc, t) => {
            const key = t.createdAt.slice(5, 10)
            if (!acc[key]) acc[key] = { name: key, tickets: 0, resolved: 0 }
            acc[key].tickets += 1
            if (t.status === 'RESOLVED' || t.status === 'CLOSED') acc[key].resolved += 1
            return acc
          }, {})
          const topAssets = Object.values(
            tickets.reduce<Record<string, { id: string; label: string; type: string; classroom: string; ticketCount: number }>>((acc, t) => {
              const aid = t.asset?.id || t.id
              if (!acc[aid]) acc[aid] = { id: aid, label: t.asset?.label || 'Activo', type: t.asset?.type || 'OTHER', classroom: t.classroom?.name || 'Sin aula', ticketCount: 0 }
              acc[aid].ticketCount += 1
              return acc
            }, {}),
          ).sort((a, b) => b.ticketCount - a.ticketCount)
          const myRank = leaderboard.find((e) => e.email === session?.email)?.rank || '-'
          setState({
            kpis: { activeTickets: open + inProgress, resolvedToday: resolved, avgResolutionTime: `${tickets.length ? Math.round((resolved / tickets.length) * 100) : 0}%`, urgentPending: tickets.filter((t) => t.priority === 'CRITICAL' && t.status !== 'CLOSED').length, totalAssets: classrooms.reduce((s, i) => s + i._count.assets, 0), totalUsers: leaderboard.length, coverageRate: myRank },
            trends: Object.values(trendsMap), topAssets, tickets: tickets.slice(0, 6), loading: false,
          })
          return
        }
        const [kpis, trends, topAssets, tickets] = await Promise.all([api.getKpis(), api.getTrends(), api.getTopAssets(), api.getTickets({ limit: 6 })])
        setState({ kpis, trends: trends.map((i) => ({ name: i.name, tickets: i.tickets ?? i.total ?? 0, resolved: i.resolved ?? 0 })), topAssets, tickets, loading: false })
      } catch (e) { console.error(e); setState((prev) => ({ ...prev, loading: false })) }
    }
    load()
  }, [analyticsEnabled, session?.email])

  const hotspot = useMemo(() => state.topAssets[0], [state.topAssets])

  return (
    <div className="space-y-6">
      {/* hero */}
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-warm-500 font-medium">{analyticsEnabled ? 'Centro de control' : 'Mi seguimiento'}</p>
            <h1 className="mt-2 text-2xl font-bold text-stone-800 sm:text-3xl lg:text-4xl leading-tight">
              {analyticsEnabled ? 'Estado en tiempo real de la infraestructura.' : 'Tus reportes y su avance.'}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-stone-500 leading-relaxed">
              {analyticsEnabled ? 'Que falla, donde falla y que tan rapido se resuelve.' : 'Que reportaste, como va cada caso y que activos te generan mas incidencias.'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-auto shrink-0">
            <div className="rounded-lg border-l-[3px] border-l-amber-500 border border-border bg-card p-3">
              <p className="text-[10px] uppercase tracking-widest text-warm-500 font-medium">{analyticsEnabled ? 'Cobertura' : 'Ranking'}</p>
              <p className="mt-1 text-2xl font-bold text-stone-800">{state.kpis?.coverageRate ?? '--'}{analyticsEnabled ? '%' : ''}</p>
            </div>
            <div className="rounded-lg border-l-[3px] border-l-emerald-500 border border-border bg-card p-3">
              <p className="text-[10px] uppercase tracking-widest text-emerald-600 font-medium">Hotspot</p>
              <p className="mt-1 text-sm font-bold text-stone-800 truncate">{hotspot?.classroom || '—'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Activos" value={state.kpis?.activeTickets ?? 0} hint="Abiertos + en progreso" icon={AlertTriangle} color="bg-amber-500" border="border-l-amber-500" />
        <Metric label="Resueltos" value={state.kpis?.resolvedToday ?? 0} hint="Cerrados o resueltos" icon={CheckCircle2} color="bg-emerald-500" border="border-l-emerald-500" />
        <Metric label="Cierre" value={state.kpis?.avgResolutionTime ?? '0%'} hint="Ratio de resolucion" icon={Clock3} color="bg-warm-600" border="border-l-warm-600" />
        <Metric label="Criticos" value={state.kpis?.urgentPending ?? 0} hint="Alta urgencia" icon={Gauge} color="bg-rose-500" border="border-l-rose-500" />
      </section>

      {/* charts */}
      <section className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{analyticsEnabled ? 'Cadencia operacional' : 'Evolucion'}</CardTitle>
                <CardDescription>Ultimos 30 dias</CardDescription>
              </div>
              <Badge className="bg-warm-50 text-warm-600">30d</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <TrendChart data={state.trends} />
          </CardContent>
        </Card>

          <Card className="lg:col-span-2 min-w-0">
          <CardHeader>
            <CardTitle>{analyticsEnabled ? 'Focos de desgaste' : 'Activos reportados'}</CardTitle>
            <CardDescription>Top friction nodes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <TopAssetsChart data={state.topAssets} />
            {state.topAssets.slice(0, 3).map((asset) => (
              <div key={asset.id} className="flex items-center justify-between rounded-lg border border-border bg-raised px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-800 truncate">{asset.label}</p>
                  <p className="text-[11px] text-stone-400 truncate">{asset.classroom}</p>
                </div>
                <Badge className="bg-rose-50 text-rose-600 shrink-0 ml-2">{asset.ticketCount}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* summary + table */}
      <section className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="rounded-xl border-l-[3px] border-l-emerald-500 border border-border bg-card p-4">
            <p className="text-[10px] uppercase tracking-widest text-emerald-600 font-medium">Inventario</p>
            <p className="mt-1 text-2xl font-bold text-stone-800">{formatCompactNumber(state.kpis?.totalAssets ?? 0)}</p>
            <p className="text-[11px] text-stone-400">activos trazados</p>
          </div>
          <div className="rounded-xl border-l-[3px] border-l-violet-500 border border-border bg-card p-4">
            <p className="text-[10px] uppercase tracking-widest text-violet-600 font-medium">Usuarios</p>
            <p className="mt-1 text-2xl font-bold text-stone-800">{formatCompactNumber(state.kpis?.totalUsers ?? 0)}</p>
            <p className="text-[11px] text-stone-400">con acceso al sistema</p>
          </div>
        </div>

        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{analyticsEnabled ? 'Trafico reciente' : 'Tus tickets'}</CardTitle>
                <CardDescription>{state.tickets.length} visibles</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="md:hidden space-y-3 p-4">
              {state.tickets.map((ticket) => (
                <div key={ticket.id} className="rounded-xl border border-border bg-raised p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-800">{ticket.title}</p>
                      <p className="mt-1 text-[11px] text-stone-500">{ticket.classroom?.name}</p>
                    </div>
                    <Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge>
                  </div>
                  <p className="mt-2 text-[11px] text-stone-400">{formatDate(ticket.createdAt)}</p>
                </div>
              ))}
              {!state.loading && state.tickets.length === 0 && (
                <div className="py-8 text-center text-sm text-stone-400">Sin tickets aun.</div>
              )}
            </div>
            <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titulo</TableHead>
                  <TableHead className="hidden sm:table-cell">Ubicacion</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden md:table-cell">Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.tickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                      <p className="text-sm font-medium text-stone-800 truncate max-w-[140px] sm:max-w-none">{ticket.title}</p>
                      <p className="text-[11px] text-stone-400 sm:hidden">{ticket.classroom?.name}</p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-stone-500 text-sm">{ticket.classroom?.name}</TableCell>
                    <TableCell><Badge className={statusColor(ticket.status)}>{statusLabel(ticket.status)}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell text-stone-400 text-xs">{formatDate(ticket.createdAt)}</TableCell>
                  </TableRow>
                ))}
                {!state.loading && state.tickets.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-stone-400">Sin tickets aun.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
