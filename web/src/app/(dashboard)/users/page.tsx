'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Award, GraduationCap, RefreshCw, Search, Shield, UserCheck, Users, Wrench, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { CardSkeleton, TableRowSkeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { cn, formatDate, initials, parseBadges, roleColor, roleLabel } from '@/lib/utils'

const easeOut = [0.23, 1, 0.32, 1] as const

type RoleFilter = 'ALL' | UserRecord['role']

interface UserRecord {
  id: string
  name: string
  email: string
  role: 'STUDENT' | 'TECHNICIAN' | 'ADMIN'
  isActive: boolean
  points: number
  level: number
  badges: string[] | string
  createdAt: string
}

const roleFilters: Array<{ value: RoleFilter; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ADMIN', label: 'Administradores' },
  { value: 'TECHNICIAN', label: 'Técnicos' },
  { value: 'STUDENT', label: 'Estudiantes' },
]

function formatNumber(value: number) {
  return new Intl.NumberFormat('es-EC').format(value ?? 0)
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  delay,
  reduceMotion,
}: {
  label: string
  value: string | number
  hint: string
  icon: typeof Users
  tone: 'signal' | 'ok' | 'info' | 'neutral'
  delay: number
  reduceMotion: boolean | null
}) {
  const tones = {
    signal: 'border-signal/25 bg-signal/10 text-signal-300',
    ok: 'border-ok/25 bg-ok/10 text-ok',
    info: 'border-info/25 bg-info/10 text-info',
    neutral: 'border-border bg-raised text-fg-soft',
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, delay, ease: easeOut }}
      className="min-w-0 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-fg-muted">{label}</p>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', tones[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 font-display text-[32px] font-semibold leading-none tracking-tight text-fg tabular">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-fg-faint">{hint}</p>
    </motion.div>
  )
}

function BadgePills({ badges }: { badges: string[] }) {
  if (!badges.length) {
    return <span className="text-xs text-fg-faint">Sin insignias</span>
  }
  return (
    <div className="flex max-w-[220px] flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-raised px-2 py-0.5 text-[11px] text-fg-soft"
        >
          <Award className="h-3 w-3 shrink-0 text-signal-300" aria-hidden="true" />
          {badge}
        </span>
      ))}
    </div>
  )
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <Badge
      className={
        active
          ? 'border-ok/30 bg-ok/10 text-ok'
          : 'border-white/10 bg-white/5 text-fg-muted'
      }
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-ok' : 'bg-fg-faint')}
        aria-hidden="true"
      />
      {active ? 'Activo' : 'Inactivo'}
    </Badge>
  )
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL')
  const reduceMotion = useReducedMotion()

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(false)
    try {
      const data = await api.getUsers()
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setError(true)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const summary = useMemo(
    () => ({
      total: users.length,
      active: users.filter((item) => item.isActive).length,
      admins: users.filter((item) => item.role === 'ADMIN').length,
      technicians: users.filter((item) => item.role === 'TECHNICIAN').length,
      students: users.filter((item) => item.role === 'STUDENT').length,
    }),
    [users],
  )

  const roleCounts = useMemo<Record<RoleFilter, number>>(
    () => ({
      ALL: summary.total,
      ADMIN: summary.admins,
      TECHNICIAN: summary.technicians,
      STUDENT: summary.students,
    }),
    [summary],
  )

  const filtered = useMemo(() => {
    const term = normalizeText(query)
    return users.filter((user) => {
      if (roleFilter !== 'ALL' && user.role !== roleFilter) return false
      if (!term) return true
      return normalizeText(user.name).includes(term) || normalizeText(user.email).includes(term)
    })
  }, [users, query, roleFilter])

  const hasFilters = query.trim() !== '' || roleFilter !== 'ALL'
  const showFullError = !loading && error && users.length === 0

  function clearFilters() {
    setQuery('')
    setRoleFilter('ALL')
  }

  return (
    <RoleGuard route="/users" roles={['ADMIN']}>
      <div className="space-y-6">
        <PageIntro
          title="Quiénes sostienen la operación"
          description="Cuentas con acceso al sistema, su rol y la actividad acumulada en la plataforma."
          aside={
            <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing || loading} className="h-9">
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin-slow')} aria-hidden="true" />
              Actualizar
            </Button>
          }
        />

        {showFullError ? (
          <Card role="alert" className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold text-fg">No se pudo cargar el directorio</p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">
              Revisa la conexión con el servidor e inténtalo de nuevo.
            </p>
            <Button className="mt-5" onClick={() => load()} disabled={loading}>
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin-slow')} aria-hidden="true" />
              Reintentar
            </Button>
          </Card>
        ) : (
          <>
            {error && users.length > 0 && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-fg-soft">No se pudo actualizar el directorio. Se muestran los últimos datos disponibles.</p>
                <Button variant="link" size="sm" onClick={() => load(true)} className="self-start px-0 sm:self-auto">
                  Reintentar
                </Button>
              </div>
            )}

            {/* Resumen */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen de usuarios">
              {loading ? (
                [0, 1, 2, 3].map((item) => <CardSkeleton key={item} />)
              ) : (
                <>
                  <MetricCard
                    label="Total de usuarios"
                    value={formatNumber(summary.total)}
                    hint="Cuentas registradas en el sistema"
                    icon={Users}
                    tone="signal"
                    delay={0}
                    reduceMotion={reduceMotion}
                  />
                  <MetricCard
                    label="Administradores"
                    value={formatNumber(summary.admins)}
                    hint="Gobierno y configuración"
                    icon={Shield}
                    tone="ok"
                    delay={0.05}
                    reduceMotion={reduceMotion}
                  />
                  <MetricCard
                    label="Técnicos"
                    value={formatNumber(summary.technicians)}
                    hint="Perfiles de soporte"
                    icon={Wrench}
                    tone="info"
                    delay={0.1}
                    reduceMotion={reduceMotion}
                  />
                  <MetricCard
                    label="Estudiantes"
                    value={formatNumber(summary.students)}
                    hint="Cuentas con rol de estudiante"
                    icon={GraduationCap}
                    tone="neutral"
                    delay={0.15}
                    reduceMotion={reduceMotion}
                  />
                </>
              )}
            </section>

            {/* Directorio */}
            <Card className="min-w-0">
              <CardHeader className="gap-4 border-b border-white/[0.06] pb-5">
                <div>
                  <CardTitle>Directorio de usuarios</CardTitle>
                  <CardDescription>Consulta y filtra las cuentas registradas. Esta vista es de solo lectura.</CardDescription>
                </div>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="w-full lg:max-w-xs">
                    <label htmlFor="user-search" className="mb-1.5 block text-xs font-medium text-fg-soft">
                      Buscar por nombre o correo
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint"
                        aria-hidden="true"
                      />
                      <Input
                        id="user-search"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Ej. María o est1@unifix.com"
                        autoComplete="off"
                        disabled={loading && users.length === 0}
                        className="pl-10 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Limpiar búsqueda"
                          className="focus-ring absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-white/5 hover:text-fg"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <fieldset className="min-w-0">
                    <legend className="mb-1.5 block text-xs font-medium text-fg-soft">Filtrar por rol</legend>
                    <div className="flex flex-wrap gap-2">
                      {roleFilters.map((filter) => {
                        const active = roleFilter === filter.value
                        return (
                          <button
                            key={filter.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setRoleFilter(filter.value)}
                            className={cn(
                              'focus-ring btn-press inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors',
                              active
                                ? 'border-signal/40 bg-signal/10 text-signal-300'
                                : 'border-border bg-ink-900 text-fg-muted hover:border-white/15 hover:text-fg',
                            )}
                          >
                            {filter.label}
                            <span className={cn('font-mono text-[10px] tabular', active ? 'text-signal-300/80' : 'text-fg-faint')}>
                              {roleCounts[filter.value]}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                </div>

                <p className="text-xs text-fg-muted" role="status" aria-live="polite">
                  {loading
                    ? 'Cargando usuarios…'
                    : `Mostrando ${filtered.length} de ${users.length} ${users.length === 1 ? 'usuario' : 'usuarios'}`}
                </p>
              </CardHeader>

              <CardContent className="p-0">
                {loading ? (
                  <div className="space-y-3 px-5 py-4">
                    {[0, 1, 2, 3, 4].map((item) => (
                      <TableRowSkeleton key={item} />
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-raised text-fg-faint">
                      {users.length === 0 ? (
                        <Users className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Search className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <p className="mt-3 text-sm font-medium text-fg-soft">
                      {users.length === 0 ? 'Aún no hay usuarios registrados' : 'Sin coincidencias'}
                    </p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-fg-muted">
                      {users.length === 0
                        ? 'Cuando se cree una cuenta aparecerá en este directorio.'
                        : 'Prueba con otro nombre o correo, o cambia el filtro de rol.'}
                    </p>
                    {users.length === 0 ? (
                      <Button variant="outline" size="sm" className="mt-4" onClick={() => load()}>
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Actualizar
                      </Button>
                    ) : (
                      <Button variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Limpiar filtros
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Cards en móvil */}
                    <div className="space-y-2.5 p-4 md:hidden">
                      {filtered.map((user) => {
                        const badges = parseBadges(user.badges)
                        return (
                          <article key={user.id} className="rounded-xl border border-border bg-ink-900/70 p-4">
                            <div className="flex items-start gap-3">
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-raised font-mono text-[11px] font-semibold text-fg-soft"
                                aria-hidden="true"
                              >
                                {initials(user.name)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-fg">{user.name}</p>
                                <p className="truncate text-xs text-fg-muted">{user.email}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  <Badge className={roleColor(user.role)}>{roleLabel(user.role)}</Badge>
                                  <StatusBadge active={user.isActive} />
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-fg-muted">
                              <span className="font-mono tabular">
                                Nivel {user.level} · {formatNumber(user.points)} pts
                              </span>
                              <span className="font-mono text-[11px] text-fg-faint tabular">Alta {formatDate(user.createdAt)}</span>
                            </div>
                            <div className="mt-2.5">
                              <BadgePills badges={badges} />
                            </div>
                          </article>
                        )
                      })}
                    </div>

                    {/* Tabla en escritorio */}
                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Usuario</TableHead>
                            <TableHead>Rol</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Nivel</TableHead>
                            <TableHead className="text-right">Puntos</TableHead>
                            <TableHead>Insignias</TableHead>
                            <TableHead className="text-right">Alta</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filtered.map((user) => (
                            <TableRow key={user.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <span
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-raised font-mono text-[11px] font-semibold text-fg-soft"
                                    aria-hidden="true"
                                  >
                                    {initials(user.name)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-[13px] font-medium text-fg">{user.name}</p>
                                    <p className="truncate text-xs text-fg-muted">{user.email}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={roleColor(user.role)}>{roleLabel(user.role)}</Badge>
                              </TableCell>
                              <TableCell>
                                <StatusBadge active={user.isActive} />
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-fg-soft tabular">{user.level}</TableCell>
                              <TableCell className="text-right font-mono text-xs font-medium text-fg tabular">
                                {formatNumber(user.points)}
                              </TableCell>
                              <TableCell>
                                <BadgePills badges={parseBadges(user.badges)} />
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right font-mono text-[11px] text-fg-faint tabular">
                                {formatDate(user.createdAt)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </RoleGuard>
  )
}
