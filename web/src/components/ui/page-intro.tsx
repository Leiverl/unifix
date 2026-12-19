import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageIntroProps {
  title: string
  description?: string
  aside?: ReactNode
  className?: string
}

export function PageIntro({ title, description, aside, className }: PageIntroProps) {
  return (
    <section className={cn('flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between', className)}>
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-[26px] font-semibold leading-[1.1] tracking-tight text-fg sm:text-[32px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-fg-muted">{description}</p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </section>
  )
}

interface IntroMetricProps {
  label: string
  value: string | number
  hint?: string
  className?: string
}

export function IntroMetric({ label, value, hint, className }: IntroMetricProps) {
  return (
    <div className={cn('rounded-xl border border-white/[0.06] bg-ink-850/80 px-3.5 py-2.5', className)}>
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold leading-none tracking-tight text-fg tabular">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-fg-faint">{hint}</p> : null}
    </div>
  )
}
