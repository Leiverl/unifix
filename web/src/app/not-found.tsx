import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-ink-950 px-4 text-center">
      <div className="pointer-events-none absolute inset-0 bg-grid-dots bg-grid-sm opacity-50" aria-hidden="true" />
      <div className="relative">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-signal/30 bg-signal/10 text-signal-300">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-fg-faint">Error 404</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">Página no encontrada</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-fg-muted">
          La dirección que abriste no existe o fue movida. Vuelve al panel para seguir donde estabas.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-press focus-ring inline-flex h-10 items-center gap-2 rounded-xl bg-signal px-4 text-sm font-semibold text-ink-950 hover:bg-signal-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver al inicio
          </Link>
          <Link
            href="/tickets"
            className="focus-ring inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-medium text-fg-soft transition-colors hover:border-white/20 hover:bg-white/[0.04]"
          >
            Ver incidentes
          </Link>
        </div>
      </div>
    </div>
  )
}
