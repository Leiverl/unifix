'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Building2, KeyRound, Radar, ShieldCheck } from 'lucide-react'
import { api, saveSession } from '@/lib/api'

export default function LoginPage() {
  const [email, setEmail] = useState('admin@unifix.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.login(email, password)
      saveSession(res.token, res.user)
      router.replace('/')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-base flex flex-col">
      <div className="h-1 w-full bg-gradient-to-r from-warm-600 via-amber-500 to-orange-500" />

      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="flex flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-12 xl:px-16">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-warm-600/20 bg-warm-50 px-3 py-1.5 text-xs text-warm-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Centro operativo FIC
          </div>

          <h1 className="mt-8 text-3xl font-bold leading-tight text-stone-900 sm:text-4xl lg:text-5xl">
            Reportes, trazabilidad y control visual en una sola experiencia.
          </h1>

          <p className="mt-4 max-w-lg text-stone-500 sm:text-lg">
            Aulas, laboratorios, tickets, QR y analítica convertidos en una operación clara para la Facultad de Ingeniería Civil.
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <Building2 className="h-5 w-5 text-emerald-600" />
              <p className="mt-3 text-2xl font-bold text-stone-800">6</p>
              <p className="text-xs text-stone-400">espacios</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <Radar className="h-5 w-5 text-warm-600" />
              <p className="mt-3 text-2xl font-bold text-stone-800">251</p>
              <p className="text-xs text-stone-400">activos</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <KeyRound className="h-5 w-5 text-orange-500" />
              <p className="mt-3 text-2xl font-bold text-stone-800">50</p>
              <p className="text-xs text-stone-400">incidentes</p>
            </div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12 lg:px-12">
          <div className="w-full max-w-md">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-warm-600 font-medium">Acceso</p>
                  <h2 className="mt-1 text-xl font-semibold text-stone-900">Entrar al sistema</h2>
                </div>
                <span className="rounded-md bg-warm-50 px-2 py-1 text-[10px] font-medium text-warm-700">Demo</span>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-sm text-stone-600">Correo</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-border bg-raised px-3 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 outline-none transition focus:border-warm-500/50 focus:ring-1 focus:ring-warm-500/30"
                    placeholder="admin@unifix.com"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm text-stone-600">Contraseña</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-border bg-raised px-3 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 outline-none transition focus:border-warm-500/50 focus:ring-1 focus:ring-warm-500/30"
                    placeholder="123456"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2 rounded-lg bg-warm-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-warm-700 disabled:opacity-50"
                >
                  {loading ? 'Conectando...' : 'Ingresar'}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </button>
              </form>

              <div className="mt-6 rounded-lg border border-border bg-raised p-3 text-xs text-stone-500">
                <p className="font-medium text-stone-700">Credenciales demo</p>
                <p className="mt-1"><span className="text-warm-600 font-medium">admin@unifix.com</span> / <span className="text-warm-600 font-medium">123456</span></p>
                <p><span className="text-warm-600 font-medium">est1@unifix.com</span> / <span className="text-warm-600 font-medium">123456</span></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
