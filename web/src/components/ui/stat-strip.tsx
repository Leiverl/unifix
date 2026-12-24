'use client'

import { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

export type StatTone = 'signal' | 'ok' | 'danger' | 'info' | 'neutral'

export interface StatItem {
  label: string
  value: ReactNode
  hint?: string
  tone?: StatTone
}

const toneDot: Record<StatTone, string> = {
  signal: 'bg-signal',
  ok: 'bg-ok',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-fg-faint',
}

const easeOut = [0.23, 1, 0.32, 1] as const

/**
 * Banda de indicadores en un solo panel con divisores finos.
 * Reemplaza las tarjetas KPI repetidas para que la lectura sea de instrumento.
 */
export function StatStrip({
  items,
  loading = false,
  label,
  className,
}: {
  items: StatItem[]
  loading?: boolean
  label?: string
  className?: string
}) {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-label={label}
      aria-busy={loading || undefined}
      className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}
    >
      <dl className="grid grid-cols-2 lg:grid-cols-4">
        {loading
          ? [0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className={cn(
                  'min-w-0 border-subtle px-5 py-4',
                  index % 2 === 0 ? 'border-r' : '',
                  index % 2 === 1 ? 'border-r-0 lg:border-r' : '',
                  index < 2 ? 'border-b lg:border-b-0' : '',
                  index === 3 ? 'lg:border-r-0' : '',
                )}
              >
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="mt-3 h-8 w-16" />
                <Skeleton className="mt-2.5 h-3 w-28" />
              </div>
            ))
          : items.map((item, index) => (
              <motion.div
                key={item.label}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.045, ease: easeOut }}
                className={cn(
                  'min-w-0 border-subtle px-5 py-4',
                  index % 2 === 0 ? 'border-r' : '',
                  index % 2 === 1 ? 'border-r-0 lg:border-r' : '',
                  index < 2 ? 'border-b lg:border-b-0' : '',
                  index === 3 ? 'lg:border-r-0' : '',
                )}
              >
                <dt className="flex items-start gap-2 text-[13px] font-medium leading-snug text-fg-muted">
                  <span className={cn('mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full', toneDot[item.tone ?? 'neutral'])} aria-hidden="true" />
                  <span>{item.label}</span>
                </dt>
                <dd className="mt-2.5 font-display text-[30px] font-semibold leading-none tracking-[-0.02em] text-fg tabular">
                  {item.value}
                </dd>
                {item.hint ? <p className="mt-1.5 text-xs leading-snug text-fg-faint">{item.hint}</p> : null}
              </motion.div>
            ))}
      </dl>
    </section>
  )
}
