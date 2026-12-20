'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, ShieldCheck, Sparkles, Wrench } from 'lucide-react'
import { api, getSessionUser, PublicStats, saveSession } from '@/lib/api'
import { ThemeSwitcher } from '@/components/theme-switcher'

const demoAccounts = [
  { role: 'Administrador', email: 'admin@unifix.com', icon: ShieldCheck },
  { role: 'Técnico', email: 'tec1@unifix.com', icon: Wrench },
  { role: 'Estudiante', email: 'est1@unifix.com', icon: GraduationCap },
]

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
      setError('Ingresa un correo institucional válido.')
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
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión')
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
      {/* Fondo técnico */}
      <div className="pointer-events-none absolute inset-0 bg-grid-dots bg-grid-sm opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-signal/[0.12] blur-[120px]" aria-hidden="true" />

      <main className="relative mx-auto grid min-h-[100dvh] w-full max-w-[1440px] lg:grid-cols-[1.05fr_0.95fr]">
        {/* Panel narrativo (escritorio) */}
        <section className="relative hidden flex-col justify-between overflow-hidden px-10 py-10 lg:flex xl:px-16">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-signal/30 bg-signal/10 text-signal-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-none tracking-tight text-fg">UniFix TI</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">Facultad de Ingeniería Civil · UTMACH</p>
            </div>
          </div>

          <div className="relative max-w-xl">
            <div className="relative mb-8 hidden h-[176px] w-full overflow-hidden rounded-2xl border border-subtle bg-ink-900/70 xl:block">
              <div className="absolute inset-0 bg-grid-dots bg-grid-sm opacity-50" aria-hidden="true" />
              <div className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal/20" aria-hidden="true" />
              <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal/30" aria-hidden="true" />
              <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal/45 bg-signal/10" aria-hidden="true" />
              <div className="signal-sweep absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full" aria-hidden="true" />
              <span className="absolute left-[22%] top-[30%] h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" aria-hidden="true" />
              <span className="absolute left-[70%] top-[38%] h-1.5 w-1.5 animate-pulse-soft rounded-full bg-signal [animation-delay:400ms]" aria-hidden="true" />
              <span className="absolute left-[58%] top-[72%] h-1.5 w-1.5 animate-pulse-soft rounded-full bg-info [animation-delay:800ms]" aria-hidden="true" />
              <p className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">Monitor de incidencias · en línea</p>
              <p className="absolute right-4 top-3 font-mono text-[10px] tabular text-fg-faint">{clock || '--:--'}</p>
            </div>

            <p className="font-display text-[44px] font-semibold leading-[1.05] tracking-[-0.03em] text-fg xl:text-[54px]">
              Cada incidencia,
              <br />
              en el <span className="text-signal-300">mapa correcto.</span>
            </p>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-fg-muted">
              Reporta fallas en aulas y laboratorios de la FIC, sigue su atención y consulta el estado de la infraestructura.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                { label: 'Espacios', value: stats?.classrooms, icon: Building2 },
                { label: 'Activos', value: stats?.assets, icon: Sparkles },
                { label: 'Incidentes', value: stats?.tickets, icon: AlertCircle },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="rounded-2xl border border-subtle bg-card/80 px-4 py-3.5">
                    <Icon className="h-4 w-4 text-signal-300" aria-hidden="true" />
                    <p className="mt-3 font-display text-2xl font-semibold leading-none text-fg tabular">
                      {item.value ?? '—'}
                    </p>
                    <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">{item.label}</p>
                  </div>
                )
              })}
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
                <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">Inicia sesión</h1>
                <p className="mt-1.5 text-sm text-fg-muted">Usa tu cuenta activa del sistema.</p>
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
              ¿Problemas para entrar? Solicita restablecimiento al administrador del sistema.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
