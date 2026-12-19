'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, BarChart3, BrainCircuit, Clock3, RefreshCw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { CardSkeleton, Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { cn, formatTimeAgo } from '@/lib/utils'

const easeOut = [0.23, 1, 0.32, 1] as const

const TrendChart = dynamic(
  () => import('@/components/charts/trend-chart').then((m) => ({ default: m.TrendChart })),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[300px] w-full" />,
  },
)

const TopAssetsChart = dynamic(
  () => import('@/components/charts/top-assets-chart').then((m) => ({ default: m.TopAssetsChart })),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4">
        {[0, 1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-10 w-full" />
        ))}
      </div>
    ),
  },
)

interface TrendPoint {
  name: string
  tickets: number
  resolved: number
}

interface TopAsset {
  id?: string
  label: string
  type?: string
  classroom?: string
  ticketCount?: number
  count?: number
}

interface Prediction {
  predictedNextWeek?: number
  predictedNextMonth?: number
  averageMonthlyTickets?: number
}

interface AnalyticsState {
  kpis: any | null
  trends: TrendPoint[]
  topAssets: TopAsset[]
  prediction: Prediction | null
  loading: boolean
  error: boolean
}

const initialState: AnalyticsState = {
  kpis: null,
  trends: [],
  topAssets: [],
  prediction: null,
  loading: true,
  error: false,
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('es-EC').format(value ?? 0)
}

function formatTrendDay(name: string) {
  const match = /^(\d{2})-(\d{2})$/.exec(name)
  return match ? `${match[2]}/${match[1]}` : name
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  delay,
  reduceMotion,
}: {
  label: string
  value: string | number
  hint: string
  icon: typeof ShieldCheck
  tone: 'signal' | 'ok' | 'info'
  delay: number
  reduceMotion: boolean | null
}) {
  const tones = {
    signal: 'border-signal/25 bg-signal/10 text-signal-300',
    ok: 'border-ok/25 bg-ok/10 text-ok',
    info: 'border-info/25 bg-info/10 text-info',
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, delay, ease: easeOut }}
      className="min-w-0 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-fg-muted">{label}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', tones[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 font-display text-[32px] font-semibold leading-none tracking-tight text-fg tabular">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-fg-faint">{hint}</p>
    </motion.div>
  )
}

export default function AnalyticsPage() {
  const [state, setState] = useState<AnalyticsState>(initialState)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const reduceMotion = useReducedMotion()

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
      setState((prev) => ({ ...prev, error: false }))
    } else {
      setState((prev) => ({ ...prev, loading: true, error: false }))
    }

    try {
      const [kpis, trends, topAssets, prediction] = await Promise.all([
        api.getKpis(),
        api.getTrends(),
        api.getTopAssets(),
        api.getPredictions(),
      ])

      setState({
        kpis: kpis || null,
        trends: Array.isArray(trends)
          ? trends.map((item: any) => ({
              name: String(item.name ?? ''),
              tickets: item.tickets ?? item.total ?? 0,
              resolved: item.resolved ?? 0,
            }))
          : [],
        topAssets: Array.isArray(topAssets) ? topAssets : [],
        prediction: prediction || null,
        loading: false,
        error: false,
      })
      setUpdatedAt(new Date())
    } catch (error) {
      console.error(error)
      setState((prev) => ({ ...prev, loading: false, error: true }))
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const trendSummary = useMemo(() => {
    if (!state.trends.length) return null
    const totalReported = state.trends.reduce((acc, item) => acc + item.tickets, 0)
    const totalResolved = state.trends.reduce((acc, item) => acc + item.resolved, 0)
    const peak = state.trends.reduce((best, item) => (item.tickets > best.tickets ? item : best), state.trends[0])
    return { totalReported, totalResolved, peak }
  }, [state.trends])

  
  const hasData = Boolean(state.kpis || state.prediction)
  const showFullError = !state.loading && state.error && !hasData

  return (
    <RoleGuard route="/analytics" roles={['ADMIN', 'TECHNICIAN']}>
      <div className="space-y-6">
        <PageIntro
          title="Analítica de incidentes"
          description="Indicadores, tendencias y focos de desgaste de la infraestructura de la FIC."
          aside={
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 sm:flex">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" aria-hidden="true" />
                <span className="font-mono text-[10px] tracking-[0.08em] text-fg-faint">
                  {updatedAt ? `Actualizado ${formatTimeAgo(updatedAt)}` : 'Cargando…'}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => load(true)}
                disabled={refreshing || state.loading}
                className="h-9"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin-slow')} aria-hidden="true" />
                Actualizar
              </Button>
            </div>
          }
        />

        {showFullError ? (
          <Card role="alert" className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold text-fg">No se pudieron cargar los indicadores</p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">
              Revisa la conexión con el servidor e inténtalo de nuevo.
            </p>
            <Button className="mt-5" onClick={() => load()} disabled={state.loading}>
              <RefreshCw className={cn('h-4 w-4', state.loading && 'animate-spin-slow')} aria-hidden="true" />
              Reintentar
            </Button>
          </Card>
        ) : (
          <>
            {state.error && hasData && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-fg-soft">No se pudieron actualizar los datos. Se muestran los últimos resultados disponibles.</p>
                <Button variant="link" size="sm" onClick={() => load(true)} className="self-start px-0 sm:self-auto">
                  Reintentar
                </Button>
              </div>
            )}

        {/* Indicadores principales */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores principales">
          {state.loading ? (
            [0, 1, 2, 3].map((item) => <CardSkeleton key={item} />)
          ) : (
            <>
              <MetricCard
                label="Cobertura operativa"
                value={state.kpis?.coverageRate != null ? `${state.kpis.coverageRate}%` : '—'}
                hint="Activos operativos sobre el total registrado"
                icon={ShieldCheck}
                tone="ok"
                delay={0}
                reduceMotion={reduceMotion}
              />
              <MetricCard
                label="Total de tickets"
                value={state.kpis?.totalTickets != null ? formatNumber(state.kpis.totalTickets) : '—'}
                hint="Incidentes registrados en el histórico"
                icon={BarChart3}
                tone="signal"
                delay={0.05}
                reduceMotion={reduceMotion}
              />
              <MetricCard
                label="Tiempo medio de cierre"
                value={state.kpis?.avgResolutionTime ?? '—'}
                hint="Desde el reporte hasta la resolución"
                icon={Clock3}
                tone="info"
                delay={0.1}
                reduceMotion={reduceMotion}
              />
              <MetricCard
                label="Predicción semanal"
                value={state.prediction?.predictedNextWeek != null ? formatNumber(state.prediction.predictedNextWeek) : '—'}
                hint="Tickets esperados para la próxima semana"
                icon={BrainCircuit}
                tone="signal"
                delay={0.15}
                reduceMotion={reduceMotion}
              />
            </>
          )}
        </section>

        {/* Gráficos */}
        <section className="grid gap-5 lg:grid-cols-5" aria-label="Gráficos de actividad">
          <Card className="min-w-0 lg:col-span-3">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Actividad de incidentes</CardTitle>
                <CardDescription>Reportados y resueltos en los últimos 30 días</CardDescription>
              </div>
              <span className="hidden shrink-0 rounded-full border border-border bg-raised px-2.5 py-1 font-mono text-[10px] text-fg-muted sm:inline-block">
                30 días
              </span>
            </CardHeader>
            <CardContent>
              {state.loading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <TrendChart data={state.trends} height={300} />
              )}
              {!state.loading && trendSummary && (
                <p className="mt-4 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-fg-muted">
                  En el periodo se registraron{' '}
                  <strong className="font-semibold text-fg-soft tabular">{formatNumber(trendSummary.totalReported)}</strong>{' '}
                  {trendSummary.totalReported === 1 ? 'ticket' : 'tickets'} y se resolvieron{' '}
                  <strong className="font-semibold text-fg-soft tabular">{formatNumber(trendSummary.totalResolved)}</strong>. El máximo diario fue de{' '}
                  <strong className="font-semibold text-fg-soft tabular">{formatNumber(trendSummary.peak.tickets)}</strong>{' '}
                  {trendSummary.peak.tickets === 1 ? 'ticket' : 'tickets'} el {formatTrendDay(trendSummary.peak.name)}.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0 lg:col-span-2">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Activos con más tickets</CardTitle>
                <CardDescription>Equipos que concentran más reportes en la FIC</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {state.loading ? (
                <div className="space-y-4">
                  {[0, 1, 2, 3, 4].map((item) => (
                    <Skeleton key={item} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <TopAssetsChart data={state.topAssets} />
              )}
            </CardContent>
          </Card>
        </section>

        {/* Motor predictivo */}
        <Card className="relative overflow-hidden border-signal/25 bg-card">
          <div className="pointer-events-none absolute inset-0 bg-signal-glow" aria-hidden="true" />
          <CardContent className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 text-signal-300">
                  <BrainCircuit className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle className="text-lg">Motor predictivo</CardTitle>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-fg-muted">
                Proyecta la demanda del próximo mes a partir del promedio de tickets creados por mes en el histórico, con un
                margen del 10 %.
              </p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-fg-faint">
                Es una referencia para planificar la atención, no un pronóstico exacto: con pocos meses de datos la
                estimación puede variar.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {state.loading ? (
                <>
                  <div className="rounded-xl border border-border bg-ink-900/70 p-4">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="mt-4 h-10 w-20" />
                    <Skeleton className="mt-3 h-3 w-28" />
                  </div>
                  <div className="rounded-xl border border-border bg-ink-900/70 p-4">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="mt-4 h-10 w-20" />
                    <Skeleton className="mt-3 h-3 w-28" />
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0 rounded-xl border border-signal/25 bg-ink-900/70 p-4">
                    <p className="font-mono text-[11px] text-fg-faint">Próximo mes</p>
                    <p className="mt-2 font-display text-[40px] font-semibold leading-none tracking-tight text-signal-300 tabular">
                      {state.prediction?.predictedNextMonth != null ? formatNumber(state.prediction.predictedNextMonth) : '—'}
                    </p>
                    <p className="mt-2 text-xs text-fg-muted">tickets estimados</p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-border bg-ink-900/70 p-4">
                    <p className="font-mono text-[11px] text-fg-faint">Promedio mensual</p>
                    <p className="mt-2 font-display text-[40px] font-semibold leading-none tracking-tight text-fg tabular">
                      {state.prediction?.averageMonthlyTickets != null ? formatNumber(state.prediction.averageMonthlyTickets) : '—'}
                    </p>
                    <p className="mt-2 text-xs text-fg-muted">tickets por mes en el histórico</p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </RoleGuard>
  )
}
