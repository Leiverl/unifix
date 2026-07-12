import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageIntroProps {
  eyebrow: string
  title: string
  description: string
  aside?: ReactNode
  className?: string
}

export function PageIntro({ eyebrow, title, description, aside, className }: PageIntroProps) {
  return (
    <section className={cn('rounded-xl border border-border bg-card p-4 sm:p-5', className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-warm-600 font-medium">{eyebrow}</p>
          <h1 className="mt-2 text-xl font-bold text-stone-900 sm:text-2xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-stone-500">{description}</p>
        </div>
        {aside ? <div className="w-full lg:w-auto lg:max-w-[46%] lg:shrink-0">{aside}</div> : null}
      </div>
    </section>
  )
}

interface IntroMetricProps {
  label: string
  value: string | number
  hint?: string
}

export function IntroMetric({ label, value, hint }: IntroMetricProps) {
  return (
    <div className="rounded-lg border border-border bg-raised px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-stone-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-stone-800">{value}</p>
      {hint ? <p className="text-[11px] text-stone-400">{hint}</p> : null}
    </div>
  )
}
