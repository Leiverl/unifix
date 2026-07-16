import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base text-center px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-warm-100 text-warm-600 mb-4">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <h1 className="text-6xl font-bold text-stone-800">404</h1>
      <p className="mt-2 text-lg text-stone-600">Página no encontrada</p>
      <p className="mt-1 text-sm text-stone-400">La página que buscas no existe o fue movida.</p>
      <Link
        href="/"
        className="mt-8 flex items-center gap-2 rounded-xl bg-warm-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-warm-500 transition-colors"
      >
        Volver al inicio
      </Link>
    </div>
  )
}
