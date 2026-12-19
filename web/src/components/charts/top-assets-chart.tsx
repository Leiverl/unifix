'use client'

interface TopAssetsChartProps {
  data: Array<{ label: string; classroom?: string; ticketCount?: number; count?: number }>
}

export function TopAssetsChart({ data }: TopAssetsChartProps) {
  const rows = (data || [])
    .map((item) => ({ ...item, value: item.ticketCount ?? item.count ?? 0 }))
    .filter((item) => item.value > 0)
    .slice(0, 6)

  if (!rows.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 py-10 text-center">
        <p className="text-sm font-medium text-fg-soft">Sin focos de desgaste</p>
        <p className="mt-1 text-xs text-fg-muted">Ningún activo concentra tickets por ahora.</p>
      </div>
    )
  }

  const max = Math.max(...rows.map((row) => row.value), 1)

  return (
    <div className="space-y-3.5">
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`} className="group">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="font-mono text-[10px] text-fg-faint tabular">{String(index + 1).padStart(2, '0')}</span>
              <p className="truncate text-[13px] font-medium text-fg">{row.label}</p>
            </div>
            <span className="shrink-0 font-mono text-xs font-medium text-signal-300 tabular">
              {row.value} {row.value === 1 ? 'ticket' : 'tickets'}
            </span>
          </div>
          {row.classroom ? <p className="ml-6 mt-0.5 truncate text-[11px] text-fg-faint">{row.classroom}</p> : null}
          <div className="ml-6 mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-signal-700 to-signal transition-[width] duration-500 ease-out-expo"
              style={{ width: `${Math.max(8, Math.round((row.value / max) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
