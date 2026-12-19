'use client'

import { Armchair, Box, Monitor, Presentation, Projector, Table2, Wrench } from 'lucide-react'
import { assetTypeLabel, cn } from '@/lib/utils'

interface Asset {
  id: string
  label: string
  type: string
  posX: number
  posY: number
  status: 'OK' | 'DAMAGED' | 'MAINTENANCE'
}

interface ClassroomMapProps {
  assets: Asset[]
  gridWidth?: number
  gridHeight?: number
  roomType?: string
  selectedAssetId?: string | null
  editable?: boolean
  onSelect?: (asset: Asset) => void
  onEmptySelect?: (x: number, y: number) => void
}

const statusStyles: Record<Asset['status'], string> = {
  OK: 'border-white/[0.08] bg-card text-fg-soft hover:border-ok/45 hover:bg-ok/[0.04]',
  DAMAGED: 'border-danger/30 bg-card text-fg-soft hover:border-danger/55 hover:bg-danger/[0.06]',
  MAINTENANCE: 'border-warn/25 bg-card text-fg-soft hover:border-warn/50 hover:bg-warn/[0.05]',
}

const statusDot: Record<Asset['status'], string> = {
  OK: 'bg-ok',
  DAMAGED: 'bg-danger',
  MAINTENANCE: 'bg-warn',
}

const labelByStatus: Record<Asset['status'], string> = {
  OK: 'Operativo',
  DAMAGED: 'Dañado',
  MAINTENANCE: 'Mantenimiento',
}

function TypeIcon({ type, className }: { type: string; className?: string }) {
  const common = { className: cn('h-3.5 w-3.5 shrink-0', className), 'aria-hidden': true as const }
  switch (type) {
    case 'COMPUTER': return <Monitor {...common} />
    case 'CHAIR': return <Armchair {...common} />
    case 'PROJECTOR': return <Projector {...common} />
    case 'BOARD': return <Presentation {...common} />
    case 'TABLE': return <Table2 {...common} />
    case 'EQUIPMENT': return <Wrench {...common} />
    case 'DESK': return <Table2 {...common} />
    default: return <Box {...common} />
  }
}

function buildColumns(columnCount: number, compact: boolean) {
  const midpoint = columnCount >= 6 ? Math.ceil(columnCount / 2) : null
  const cellWidth = compact ? 'minmax(96px, 1fr)' : 'minmax(80px, 1fr)'

  if (!midpoint) {
    return { template: `repeat(${columnCount}, ${cellWidth})`, midpoint: null }
  }

  return {
    template: `repeat(${midpoint}, ${cellWidth}) minmax(18px, 24px) repeat(${columnCount - midpoint}, ${cellWidth})`,
    midpoint,
  }
}

export function ClassroomMap({
  assets,
  gridWidth = 8,
  gridHeight = 6,
  roomType,
  selectedAssetId,
  editable = false,
  onSelect,
  onEmptySelect,
}: ClassroomMapProps) {
  const frontAssets = assets.filter((asset) => asset.posY === 0).sort((a, b) => a.posX - b.posX)
  const roomAssets = assets.filter((asset) => asset.posY > 0)
  const usedWidth = roomAssets.reduce((max, asset) => Math.max(max, asset.posX), 0)
  const usedHeight = roomAssets.reduce((max, asset) => Math.max(max, asset.posY), 0)
  const columnCount = Math.max(1, editable ? gridWidth : usedWidth || gridWidth)
  const rowCount = Math.max(1, editable ? gridHeight : usedHeight || gridHeight)
  const { template, midpoint } = buildColumns(columnCount, !editable)

  const frontLabel = roomType === 'LABORATORY'
    ? 'Frente del laboratorio'
    : roomType === 'WORKSHOP'
      ? 'Frente del taller'
      : 'Frente del aula'

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.07] bg-ink-900/60 p-3 sm:p-4">
        {/* Franja docente */}
        <div className="rounded-xl border border-dashed border-white/[0.12] bg-white/[0.025] px-3.5 py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2.5">
              <Presentation className="h-4 w-4 text-signal-300" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-fg">{frontLabel}</p>
                <p className="mt-0.5 text-[11px] text-fg-faint">Pizarra, proyección y escritorio docente (fila 0)</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {frontAssets.length > 0 ? (
                frontAssets.map((asset) => {
                  const active = selectedAssetId === asset.id
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => onSelect?.(asset)}
                      aria-pressed={active}
                      aria-label={`${asset.label}, ${assetTypeLabel(asset.type)}, ${labelByStatus[asset.status]}`}
                      className={cn(
                        'focus-ring btn-press group flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors',
                        statusStyles[asset.status],
                        active && 'ring-2 ring-signal ring-offset-2 ring-offset-ink-900',
                      )}
                    >
                      <TypeIcon type={asset.type} className="opacity-80" />
                      <span className="min-w-0">
                        <span className="block max-w-[130px] truncate text-[11px] font-semibold leading-tight">{asset.label}</span>
                        <span className="mt-0.5 block text-[10px] opacity-80">{assetTypeLabel(asset.type)}</span>
                      </span>
                    </button>
                  )
                })
              ) : (
                <>
                  <span className="rounded-lg border border-dashed border-white/[0.1] px-2.5 py-1.5 text-[11px] text-fg-faint">Pizarra / proyección</span>
                  <span className="rounded-lg border border-dashed border-white/[0.1] px-2.5 py-1.5 text-[11px] text-fg-faint">Puesto docente</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Malla de activos */}
        <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.06] bg-ink-950/60 p-3 scroll-thin">
          <div className="grid gap-2" style={{ gridTemplateColumns: template }}>
            {Array.from({ length: rowCount * columnCount }).map((_, index) => {
              const x = (index % columnCount) + 1
              const y = Math.floor(index / columnCount) + 1
              const asset = roomAssets.find((item) => item.posX === x && item.posY === y)
              const gridColumn = midpoint && x > midpoint ? x + 1 : x

              if (!asset) {
                if (editable) {
                  return (
                    <button
                      key={`empty-${x}-${y}`}
                      type="button"
                      style={{ gridColumn }}
                      onClick={() => onEmptySelect?.(x, y)}
                      aria-label={`Mover activo a columna ${x}, fila ${y}`}
                      className="focus-ring flex h-[74px] items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-white/[0.015] px-2 text-center text-[10px] font-medium text-fg-faint transition-colors hover:border-signal/40 hover:bg-signal/[0.05] hover:text-signal-300"
                    >
                      Mover aquí
                    </button>
                  )
                }
                return (
                  <div
                    key={`empty-${x}-${y}`}
                    style={{ gridColumn }}
                    className="h-[74px] rounded-xl border border-dashed border-white/[0.04]"
                    aria-hidden="true"
                  />
                )
              }

              const active = selectedAssetId === asset.id
              return (
                <button
                  key={asset.id}
                  type="button"
                  style={{ gridColumn }}
                  onClick={() => onSelect?.(asset)}
                  aria-pressed={active}
                  aria-label={`${asset.label}, ${assetTypeLabel(asset.type)}, ${labelByStatus[asset.status]}`}
                  className={cn(
                    'focus-ring btn-press group h-[74px] overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-colors',
                    statusStyles[asset.status],
                    active && 'ring-2 ring-signal ring-offset-2 ring-offset-ink-950',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <TypeIcon type={asset.type} className="opacity-75" />
                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', statusDot[asset.status])} aria-hidden="true" />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] font-semibold leading-tight">{asset.label}</p>
                  <p className="mt-0.5 truncate text-[10px] opacity-75">{assetTypeLabel(asset.type)}</p>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-fg-muted">
          {Object.entries(labelByStatus).map(([key, label]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className={cn('h-1.5 w-1.5 rounded-full', statusDot[key as Asset['status']])} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {editable && (
            <span className="rounded-full border border-signal/30 bg-signal/10 px-2.5 py-0.5 font-mono text-[10px] text-signal-300">
              Modo edición
            </span>
          )}
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] text-fg-faint tabular">
            {gridWidth} × {gridHeight}
          </span>
        </div>
      </div>
    </div>
  )
}
