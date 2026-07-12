'use client'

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
  OK: 'border-emerald-300 bg-emerald-50 text-emerald-700',
  DAMAGED: 'border-rose-300 bg-rose-50 text-rose-700',
  MAINTENANCE: 'border-amber-300 bg-amber-50 text-amber-700',
}

const labelByStatus: Record<string, string> = {
  OK: 'Operativo',
  DAMAGED: 'Danado',
  MAINTENANCE: 'Mantenimiento',
}

const typeSurface: Record<string, string> = {
  COMPUTER: 'shadow-[inset_0_-2px_0_rgba(14,116,144,0.14)]',
  DESK: 'shadow-[inset_0_-2px_0_rgba(180,83,9,0.14)]',
  CHAIR: 'shadow-[inset_0_-2px_0_rgba(107,114,128,0.16)]',
  PROJECTOR: 'shadow-[inset_0_-2px_0_rgba(124,58,237,0.16)]',
  BOARD: 'shadow-[inset_0_-2px_0_rgba(22,101,52,0.16)]',
  TABLE: 'shadow-[inset_0_-2px_0_rgba(30,64,175,0.16)]',
  EQUIPMENT: 'shadow-[inset_0_-2px_0_rgba(17,24,39,0.14)]',
  OTHER: '',
}

function buildColumns(columnCount: number, compact: boolean) {
  const midpoint = columnCount >= 6 ? Math.ceil(columnCount / 2) : null
  const cellWidth = compact ? 'minmax(96px, 1fr)' : 'minmax(74px, 1fr)'

  if (!midpoint) {
    return {
      template: `repeat(${columnCount}, ${cellWidth})`,
      midpoint: null,
    }
  }

  return {
    template: `repeat(${midpoint}, ${cellWidth}) minmax(20px, 28px) repeat(${columnCount - midpoint}, ${cellWidth})`,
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

  const roomTypeLabel = roomType === 'LABORATORY'
    ? 'Frente del laboratorio'
    : roomType === 'WORKSHOP'
      ? 'Frente del taller'
      : 'Frente del aula'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border bg-raised px-4 py-3 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-warm-600">Zona del aula</p>
            <p className="mt-0.5 text-xs text-stone-500">Vista operativa de los activos con frente docente y circulacion central.</p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {editable && (
              <span className="rounded-md border border-warm-200 bg-warm-50 px-2 py-1 text-[10px] font-medium text-warm-700">
                Modo edicion
              </span>
            )}
            <span className="rounded-md border border-border bg-card px-2 py-1 text-[10px] text-stone-500">
              {gridWidth}x{gridHeight}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-[#f4efe8] p-4 sm:p-5">
          <div className="rounded-xl border border-warm-200/70 bg-white/70 px-4 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-warm-700">{roomTypeLabel}</p>
                <p className="mt-1 text-sm text-stone-600">La franja superior representa la pizarra, proyeccion y el espacio del docente.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {frontAssets.length > 0 ? frontAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => onSelect?.(asset)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-left text-xs transition',
                      statusStyles[asset.status],
                      typeSurface[asset.type],
                      selectedAssetId === asset.id && 'ring-2 ring-warm-400/60',
                    )}
                  >
                    <p className="font-semibold leading-tight">{asset.label}</p>
                    <p className="mt-0.5 text-[10px] opacity-80">{assetTypeLabel(asset.type)}</p>
                  </button>
                )) : (
                  <>
                    <div className="rounded-lg border border-dashed border-border bg-card px-3 py-2 text-xs text-stone-500">Pizarra / proyeccion</div>
                    <div className="rounded-lg border border-dashed border-border bg-card px-3 py-2 text-xs text-stone-500">Puesto docente</div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-[#faf7f2] p-3">
            <div className="grid gap-2.5" style={{ gridTemplateColumns: template }}>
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
                        className="flex h-20 items-center justify-center rounded-xl border border-dashed border-border/70 bg-white/60 text-[10px] uppercase tracking-wider text-stone-400 transition hover:border-warm-300 hover:text-warm-700"
                      >
                        Mover aqui
                      </button>
                    )
                  }

                  return (
                    <div
                      key={`empty-${x}-${y}`}
                      style={{ gridColumn }}
                      className="h-20 rounded-xl border border-dashed border-border/60 bg-transparent"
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
                    className={cn(
                      'group h-20 rounded-xl border px-3 py-2 text-left transition hover:-translate-y-0.5',
                      statusStyles[asset.status],
                      typeSurface[asset.type],
                      active && 'ring-2 ring-warm-400/60',
                    )}
                  >
                    <p className="truncate text-[11px] font-semibold leading-tight">{asset.label}</p>
                    <p className="mt-1 truncate text-[10px] opacity-80">{assetTypeLabel(asset.type)}</p>
                    <span className="mt-2 inline-block rounded bg-black/5 px-1.5 py-0.5 text-[8px] uppercase tracking-wider">
                      {labelByStatus[asset.status]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {Object.entries(labelByStatus).map(([key, label]) => (
          <span key={key} className={cn('rounded-md px-2 py-1', statusStyles[key as Asset['status']])}>
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
