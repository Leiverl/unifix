'use client'

import { useEffect, useState } from 'react'
import { BarChart3, BrainCircuit, Cpu, ShieldCheck } from 'lucide-react'
import { TrendChart } from '@/components/charts/trend-chart'
import { TopAssetsChart } from '@/components/charts/top-assets-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { api } from '@/lib/api'

export default function AnalyticsPage() {
  const [kpis, setKpis] = useState<any>(null)
  const [trends, setTrends] = useState<any[]>([])
  const [topAssets, setTopAssets] = useState<any[]>([])
  const [prediction, setPrediction] = useState<any>(null)

  useEffect(() => {
    Promise.all([api.getKpis(), api.getTrends(), api.getTopAssets(), api.getPredictions()])
      .then(([k, t, a, p]) => {
        setKpis(k)
        setTrends(t.map((item) => ({ name: item.name, tickets: item.tickets ?? item.total ?? 0, resolved: item.resolved ?? 0 })))
        setTopAssets(a)
        setPrediction(p)
      })
      .catch(console.error)
  }, [])

  return (
    <RoleGuard route="/analytics" roles={['ADMIN', 'TECHNICIAN']}>
    <div className="space-y-6">
      <PageIntro
        eyebrow="Radar analítico"
        title="De datos operativos a decisiones defendibles"
        description="Esta capa es la que eleva UniFix TI por encima de un sistema de tickets clásico: prioriza, predice y justifica intervenciones con evidencia cuantificable."
        aside={
          <div className="grid gap-4 sm:grid-cols-2">
            <IntroMetric label="Predicción semanal" value={prediction?.predictedNextWeek ?? 0} />
            <IntroMetric label="Cobertura" value={`${kpis?.coverageRate ?? '--'}%`} />
          </div>
        }
      />

      <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Cobertura operativa', value: `${kpis?.coverageRate ?? '--'}%`, hint: 'activos disponibles', icon: ShieldCheck, tone: 'from-emerald-50 to-emerald-50/50' },
          { label: 'Total tickets', value: kpis?.totalTickets ?? 0, hint: 'histórico cargado', icon: BarChart3, tone: 'from-warm-50 to-warm-50/50' },
          { label: 'Promedio cierre', value: kpis?.avgResolutionTime ?? '0 h', hint: 'tiempo de respuesta medio', icon: Cpu, tone: 'from-amber-50 to-amber-50/50' },
          { label: 'Predicción semanal', value: prediction?.predictedNextWeek ?? 0, hint: 'tickets esperados', icon: BrainCircuit, tone: 'from-violet-50 to-fuchsia-50/50' },
        ].map((item) => {
          const Icon = item.icon
          return (
              <div key={item.label} className={`rounded-xl border border-border bg-gradient-to-b ${item.tone} p-4 sm:p-5 min-w-0`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-stone-500">{item.label}</p>
                    <p className="mt-3 break-words text-3xl font-semibold text-stone-800">{item.value}</p>
                    <p className="mt-2 text-sm text-stone-500">{item.hint}</p>
                  </div>
                <div className="rounded-xl border border-border bg-raised p-3">
                  <Icon className="h-5 w-5 text-stone-800" />
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="rounded-xl border-border bg-card text-stone-800">
          <CardHeader>
            <CardTitle className="text-stone-800">Pulso histórico</CardTitle>
            <CardDescription className="text-stone-500">Relación entre entradas y resoluciones recientes</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={trends} />
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card text-stone-800">
          <CardHeader>
            <CardTitle className="text-stone-800">Activos con mayor presión</CardTitle>
            <CardDescription className="text-stone-500">Equipos o nodos que más tickets concentran</CardDescription>
          </CardHeader>
          <CardContent>
            <TopAssetsChart data={topAssets} />
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className="rounded-xl border-border bg-card text-stone-800">
          <CardHeader>
            <CardTitle className="text-stone-800">Motor predictivo</CardTitle>
            <CardDescription className="text-stone-500">Lectura simple para jurado y toma de decisión</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 sm:p-5 min-w-0">
              <p className="text-[11px] uppercase tracking-[0.24em] text-violet-700">Siguiente mes</p>
              <p className="mt-3 break-words text-3xl font-semibold text-stone-800 sm:text-4xl">{prediction?.predictedNextMonth ?? 0}</p>
              <p className="mt-2 text-sm text-stone-600">tickets proyectados si la tendencia actual se mantiene.</p>
            </div>
            <div className="rounded-xl border border-warm-200 bg-warm-50 p-4 sm:p-5 min-w-0">
              <p className="text-[11px] uppercase tracking-[0.24em] text-warm-700">Promedio mensual</p>
              <p className="mt-3 break-words text-3xl font-semibold text-stone-800 sm:text-4xl">{prediction?.averageMonthlyTickets ?? 0}</p>
              <p className="mt-2 text-sm text-stone-600">casos sobre los que se construye la predicción.</p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
    </RoleGuard>
  )
}
