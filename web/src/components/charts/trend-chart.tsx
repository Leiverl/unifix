'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface TrendChartProps {
  data: Array<{ name: string; tickets?: number; total?: number; resolved?: number }>
  height?: number
}

interface TooltipPayloadItem {
  dataKey?: string | number
  value?: number | string
  color?: string
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-ink-850/95 px-3.5 py-2.5 shadow-popover backdrop-blur">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div key={String(item.dataKey)} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.dataKey === 'resolved' ? 'var(--chart-resolved)' : 'var(--chart-report)' }}
              aria-hidden="true"
            />
            <span className="text-fg-muted">{item.dataKey === 'resolved' ? 'Resueltos' : 'Reportados'}</span>
            <span className="ml-auto font-mono font-medium text-fg tabular">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TrendChart({ data, height = 280 }: TrendChartProps) {
  const series = (data || []).map((item) => ({
    name: item.name,
    tickets: item.tickets ?? item.total ?? 0,
    resolved: item.resolved ?? 0,
  }))

  if (!series.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center" style={{ minHeight: height }}>
        <p className="text-sm font-medium text-fg-soft">Sin actividad en el periodo</p>
        <p className="mt-1 text-xs text-fg-muted">Cuando se registren tickets, la línea aparece aquí.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[11px] text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal" aria-hidden="true" /> Reportados
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" /> Resueltos
        </span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={series} margin={{ top: 8, right: 14, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="ticketsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-report)" stopOpacity={0.26} />
              <stop offset="100%" stopColor="var(--chart-report)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-resolved)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--chart-resolved)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            axisLine={false}
            tickLine={false}
            tickMargin={10}
            minTickGap={16}
            interval={Math.max(0, Math.ceil(series.length / 8) - 1)}
          />
          <YAxis
            tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={36}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--chart-grid)', strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="tickets"
            stroke="var(--chart-report)"
            strokeWidth={2}
            fill="url(#ticketsFill)"
            dot={false}
            activeDot={{ r: 4, fill: 'var(--chart-report)', stroke: 'var(--card)', strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="resolved"
            stroke="var(--chart-resolved)"
            strokeWidth={2}
            fill="url(#resolvedFill)"
            dot={false}
            activeDot={{ r: 4, fill: 'var(--chart-resolved)', stroke: 'var(--card)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
