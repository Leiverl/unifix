'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-stone-800">Algo salió mal</h2>
      <p className="mt-1 max-w-md text-sm text-stone-500 leading-relaxed">
        {error.message || 'Ocurrió un error inesperado al cargar esta sección.'}
      </p>
      <button
        onClick={reset}
        className="mt-6 flex items-center gap-2 rounded-xl bg-warm-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-warm-500"
      >
        <RefreshCw className="h-4 w-4" />
        Intentar de nuevo
      </button>
    </div>
  )
}
