'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, ShieldCheck, Wrench } from 'lucide-react'
import { api, getSessionUser, PublicStats, saveSession } from '@/lib/api'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { cn } from '@/lib/utils'

const demoAccounts = [
  { role: 'Administrador', email: 'admin@unifix.com', icon: ShieldCheck },
  { role: 'Técnico', email: 'tec1@unifix.com', icon: Wrench },
  { role: 'Estudiante', email: 'est1@unifix.com', icon: GraduationCap },
]

type SeatState = 'ok' | 'warn' | 'danger'

const seatStates: Record<number, SeatState> = {
  6: 'danger',
  14: 'warn',
  21: 'danger',
  27: 'warn',
}

const seatClasses: Record<SeatState, string> = {
  ok: 'border-border bg-card text-fg-faint',
  warn: 'border-warn/35 bg-warn/10 text-warn',
  danger: 'border-danger/35 bg-danger/10 text-danger',
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<PublicStats | null>(null)
  const [clock, setClock] = useState('')
  const router = useRouter()

  useEffect(() => {
    const updateClock = () => setClock(new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }))
    updateClock()
    const timer = setInterval(updateClock, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const session = getSessionUser()
    if (session && typeof window !== 'undefined' && localStorage.getItem('token')) {
      router.replace(session.role === 'STUDENT' ? '/tickets' : '/')
    }
  }, [router])

  useEffect(() => {
    api.getPublicStats().then(setStats).catch(() => null)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Escribe un correo válido, por ejemplo nombre@utmachala.edu.ec.')
      return
    }
    if (!password) {
      setError('Ingresa tu contraseña.')
      return
    }
    setLoading(true)
    try {
      const res = await api.login(email.trim(), password)
      saveSession(res.token, res.user)
      const isStudent = res.user.role === 'STUDENT'
      router.replace(isStudent ? '/tickets' : '/')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión. Revisa tus datos e inténtalo otra vez.')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail)
    setPassword('123456')
    setError('')
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-ink-950 text-fg">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeSwitcher />
      </div>

      <main className="relative mx-auto grid min-h-[100dvh] w-full max-w-[1440px] lg:grid-cols-[1.05fr_0.95fr]">
        {/* Panel izquierdo: marca + plano de aula (escritorio) */}
        <section className="relative hidden flex-col justify-between px-10 py-10 lg:flex xl:px-16">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-signal/30 bg-signal/10 text-signal-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-none tracking-tight text-fg">UniFix TI</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">Facultad de Ingeniería Civil · UTMACH</p>
            </div>
          </div>

          <div className="max-w-[460px] py-6">
            <h1 className="font-display text-[42px] font-semibold leading-[1.05] tracking-[-0.03em] text-fg xl:text-[52px]">
              El estado de la FIC,
              <br />
              <span className="text-signal-300">aula por aula.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fg-muted">
              Reporta la falla sobre el activo exacto y sigue el ticket hasta que se resuelva.
            </p>

            {/* Plano de aula: pequeña pieza de ingeniería, no una tarjeta genérica */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-44px_rgba(15,23,42,0.5)]">
              <div className="flex items-center justify-between border-b border-subtle px-4 py-3">
                <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted">
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" aria-hidden="true" />
                  Plano de aula
                </span>
                <span className="font-mono text-[10px] tabular text-fg-faint">{clock || '--:--'}</span>
              </div>

              <div className="blueprint p-4 xl:p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-[15px] font-semibold tracking-tight text-fg">Auditorio Principal FIC</p>
                  <span className="shrink-0 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[9px] text-fg-faint">
                    PISO 0 · 10 × 8
                  </span>
                </div>

                <div className="mt-3 rounded-lg border border-dashed border-fg-faint/40 bg-card/80 py-1.5 text-center font-mono text-[9px] uppercase tracking-[0.16em] text-fg-faint">
                  Pizarra · proyección
                </div>

                <div className="mt-3 grid grid-cols-8 gap-1.5" aria-hidden="true">
                  {Array.from({ length: 32 }).map((_, index) => {
                    const state = seatStates[index] ?? 'ok'
                    const reported = index === 6
                    return (
                      <div
                        key={index}
                        className={cn(
                          'flex h-8 items-center justify-center rounded-md border font-mono text-[9px] tabular',
                          seatClasses[state],
                          reported && 'ring-2 ring-signal ring-offset-1 ring-offset-ink-950',
                        )}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </div>
                    )
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-muted">
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> Operativo</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" /> Mantenimiento</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-danger" aria-hidden="true" /> Con reporte</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-subtle px-4 py-3 font-mono text-[10px] text-fg-faint">
                <span><strong className="font-semibold text-fg-soft tabular">{stats?.classrooms ?? '—'}</strong> aulas</span>
                <span><strong className="font-semibold text-fg-soft tabular">{stats?.assets ?? '—'}</strong> activos</span>
                <span><strong className="font-semibold text-fg-soft tabular">{stats?.tickets ?? '—'}</strong> incidentes registrados</span>
              </div>
            </div>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">INNOVA UTMACH 2026 · Gestión de activos e incidentes</p>
        </section>

        {/* Formulario */}
        <section className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:border-l lg:border-subtle lg:bg-ink-900/40 lg:px-12">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-signal/30 bg-signal/10 text-signal-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-base font-semibold leading-none text-fg">UniFix TI</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-fg-faint">FIC · UTMACH</p>
              </div>
            </div>

            <div className="rounded-2xl border border-subtle bg-ink-850/90 p-6 shadow-popover sm:p-7">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Inicia sesión</h2>
                <p className="mt-1.5 text-sm text-fg-muted">Usa tu cuenta registrada en UniFix TI.</p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/[0.08] px-3.5 py-3 text-sm text-danger animate-slide-in-top">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-fg-soft">Correo institucional</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field pl-10"
                      placeholder="tu-correo@institucion.edu"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-fg-soft">Contraseña</label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field pl-10 pr-11"
                      placeholder="Ingresa tu contraseña"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="focus-ring absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-press focus-ring group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-signal text-sm font-semibold text-on-signal transition-colors hover:bg-signal-400 disabled:opacity-55"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-on-signal/25 border-t-on-signal" aria-hidden="true" />
                      Conectando…
                    </>
                  ) : (
                    <>
                      Ingresar
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 border-t border-subtle pt-5">
                <p className="text-[11px] font-medium text-fg-faint">Cuentas de demostración · contraseña <span className="font-mono text-fg-muted">123456</span></p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {demoAccounts.map((account) => {
                    const Icon = account.icon
                    return (
                      <button
                        key={account.email}
                        type="button"
                        onClick={() => fillDemo(account.email)}
                        title={account.email}
                        className="focus-ring btn-press flex flex-col items-center gap-1.5 rounded-xl border border-subtle bg-ink-900 px-2 py-2.5 text-[11px] font-medium text-fg-muted transition-colors hover:border-signal/30 hover:bg-signal/[0.06] hover:text-fg"
                      >
                        <Icon className="h-4 w-4 text-signal-300" aria-hidden="true" />
                        {account.role}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs leading-relaxed text-fg-faint">
              ¿No puedes entrar? Pide al administrador que te restablezca la contraseña.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
