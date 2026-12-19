'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import Link from 'next/link'

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-display text-xl font-semibold tracking-tight text-fg">Algo salió mal</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-fg-muted">
        No pudimos cargar esta sección. Intenta de nuevo; si el problema continúa, recarga la página.
      </p>
      {process.env.NODE_ENV !== 'production' && error?.message ? (
        <p className="mt-2 max-w-md font-mono text-[11px] text-fg-faint">{error.message}</p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="btn-press focus-ring inline-flex h-10 items-center gap-2 rounded-xl bg-signal px-4 text-sm font-semibold text-ink-950 hover:bg-signal-400"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Intentar de nuevo
        </button>
        <Link
          href="/"
          className="focus-ring inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-medium text-fg-soft transition-colors hover:border-white/20 hover:bg-white/[0.04]"
        >
          Ir al inicio
        </Link>
      </div>
    </div>
  )
}
