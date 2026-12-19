'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Award, Info, Medal, RefreshCw, Trophy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageIntro } from '@/components/ui/page-intro'
import { CardSkeleton, Skeleton, TableRowSkeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api, getSessionUser, type SessionUser } from '@/lib/api'
import { cn, initials, parseBadges, roleLabel } from '@/lib/utils'

const easeOut = [0.23, 1, 0.32, 1] as const

type Role = 'STUDENT' | 'TECHNICIAN' | 'ADMIN'

interface LeaderboardEntry {
  id: string
  name: string
  email?: string
  points: number
  level: number
  badges: string[] | string
  ticketsResolved: number
  role: Role
  rank: number
}

interface MyStats {
  id: string
  name: string
  email: string
  points: number
  level: number
  badges: string[] | string
  role: Role
  ticketCount: number
  resolvedCount: number
  rank: number
}

const podiumStyles = [
  {
    label: '1.º',
    card: 'border-warn/35 lg:py-6',
    avatar: 'border-warn/30 bg-warn/10 text-warn',
    badge: 'border-warn/30 bg-warn/10 text-warn',
    points: 'text-warn',
  },
  {
    label: '2.º',
    card: 'border-border',
    avatar: 'border-white/15 bg-white/[0.06] text-fg-soft',
    badge: 'border-white/15 bg-white/[0.06] text-fg-soft',
    points: 'text-fg',
  },
  {
    label: '3.º',
    card: 'border-border',
    avatar: 'border-signal/25 bg-signal/10 text-signal-300',
    badge: 'border-signal/25 bg-signal/10 text-signal-300',
    points: 'text-signal-300',
  },
]

function formatNumber(value: number) {
  return new Intl.NumberFormat('es-EC').format(value ?? 0)
}

function BadgePills({ badges }: { badges: string[] }) {
  if (!badges.length) {
    return <span className="text-xs text-fg-faint">Sin insignias</span>
  }
  return (
    <div className="flex flex-wrap gap-1.5">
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

function PodiumCard({
  entry,
  place,
  isCurrent,
  reduceMotion,
  delay,
}: {
  entry: LeaderboardEntry
  place: number
  isCurrent: boolean
  reduceMotion: boolean | null
  delay: number
}) {
  const style = podiumStyles[place] ?? podiumStyles[2]
  const featured = place === 0

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, delay, ease: easeOut }}
      className={cn(
        'flex min-w-0 flex-col rounded-2xl border bg-card p-5',
        style.card,
        isCurrent && 'bg-signal/[0.04]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-xl border font-mono font-semibold',
              featured ? 'h-12 w-12 text-xs' : 'h-10 w-10 text-[11px]',
              style.avatar,
            )}
            aria-hidden="true"
          >
            {initials(entry.name)}
          </span>
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-display text-base font-semibold tracking-tight text-fg">{entry.name}</span>
              {isCurrent && (
                <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                  Tú
                </Badge>
              )}
            </p>
            <p className="mt-0.5 truncate text-xs text-fg-muted">
              Nivel {entry.level} · {roleLabel(entry.role)}
            </p>
          </div>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium',
            style.badge,
          )}
        >
          <Medal className="h-3.5 w-3.5" aria-hidden="true" />
          {style.label}
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'font-display font-semibold leading-none tracking-tight tabular',
              featured ? 'text-[44px]' : 'text-[36px]',
              style.points,
            )}
          >
            {formatNumber(entry.points)}
          </p>
          <p className="mt-2 text-xs text-fg-muted">puntos acumulados</p>
        </div>
        {entry.role === 'TECHNICIAN' && (
          <p className="shrink-0 text-right text-[11px] leading-tight text-fg-muted">
            <span className="block font-mono text-sm font-medium text-fg-soft tabular">{formatNumber(entry.ticketsResolved)}</span>
            resueltos
          </p>
        )}
      </div>
    </motion.article>
  )
}

export default function GamificationPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [myStats, setMyStats] = useState<MyStats | null>(null)
  const [session, setSession] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    setSession(getSessionUser())
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const [board, stats] = await Promise.all([
        api.getLeaderboard(),
        api.getMyStats().catch(() => null),
      ])
      setEntries(Array.isArray(board) ? board : [])
      setMyStats(stats || null)
    } catch (err) {
      console.error(err)
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const sorted = useMemo(
    () => [...entries].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (b.points ?? 0) - (a.points ?? 0)),
    [entries],
  )
  const podium = useMemo(() => sorted.slice(0, 3), [sorted])
  const students = useMemo(() => sorted.filter((entry) => entry.role === 'STUDENT'), [sorted])
  const technicians = useMemo(() => sorted.filter((entry) => entry.role === 'TECHNICIAN'), [sorted])

  const myId = session?.id ?? myStats?.id
  const myEmail = session?.email ?? myStats?.email
  const isCurrent = useCallback(
    (entry: { id?: string; email?: string }) =>
      Boolean((myId && entry.id === myId) || (myEmail && entry.email === myEmail)),
    [myId, myEmail],
  )

  return (
    <div className="space-y-6">
      <PageIntro
        title="Logros y ranking"
        description="Puntos, niveles e insignias de estudiantes y técnicos que participan en la operación de la FIC."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm leading-relaxed text-fg-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-signal-300" aria-hidden="true" />
        <p>
          El ranking se ordena por los puntos registrados en cada perfil; en los técnicos se muestra además cuántos
          tickets resueltos o cerrados tienen asignados.
        </p>
      </div>

      {loading ? (
        <div className="space-y-5" aria-label="Cargando ranking" role="status">
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <CardSkeleton key={item} />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {[0, 1].map((item) => (
              <Card key={item} className="min-w-0">
                <CardHeader>
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-56" />
                </CardHeader>
                <CardContent className="space-y-2">
                  {[0, 1, 2, 3].map((row) => (
                    <TableRowSkeleton key={row} />
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : error ? (
        <Card role="alert" className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-lg font-semibold text-fg">No se pudo cargar el ranking</p>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">
            Revisa la conexión con el servidor e inténtalo de nuevo.
          </p>
          <Button className="mt-5" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reintentar
          </Button>
        </Card>
      ) : entries.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-raised text-fg-faint">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-lg font-semibold text-fg">Todavía no hay datos en el ranking</p>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">
            Cuando existan usuarios activos con puntos registrados aparecerán en esta sección.
          </p>
          <Link href="/tickets" className={cn(buttonVariants({ size: 'sm' }), 'mt-5')}>
            Ir a incidentes
          </Link>
        </Card>
      ) : (
        <>
          {myStats && (
            <Card className="min-w-0">
              <CardContent className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 font-mono text-xs font-semibold text-signal-300"
                    aria-hidden="true"
                  >
                    {initials(myStats.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2">
                      <span className="truncate font-display text-base font-semibold tracking-tight text-fg">{myStats.name}</span>
                      <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                        Tú
                      </Badge>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-fg-muted">
                      {roleLabel(myStats.role)} · Nivel {myStats.level}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:min-w-[520px]">
                  {[
                    { label: 'Puesto', value: `#${myStats.rank}`, accent: true },
                    { label: 'Puntos', value: formatNumber(myStats.points) },
                    { label: 'Tickets reportados', value: formatNumber(myStats.ticketCount) },
                    { label: 'Resueltos', value: formatNumber(myStats.resolvedCount) },
                    { label: 'Insignias', value: formatNumber(parseBadges(myStats.badges).length) },
                  ].map((item) => (
                    <div key={item.label} className="min-w-0 rounded-xl border border-white/[0.06] bg-ink-900/70 px-3 py-2.5">
                      <dt className="truncate text-[11px] text-fg-faint">{item.label}</dt>
                      <dd
                        className={cn(
                          'mt-1 font-display text-xl font-semibold leading-none tracking-tight tabular',
                          item.accent ? 'text-signal-300' : 'text-fg',
                        )}
                      >
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          {/* Podio */}
          <section className="space-y-3" aria-label="Tres primeros puestos">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-semibold tracking-tight text-fg">Tres primeros puestos</h2>
              <p className="text-xs text-fg-faint">Ordenados por puntos</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {podium.map((entry, index) => (
                <PodiumCard
                  key={entry.id}
                  entry={entry}
                  place={index}
                  isCurrent={isCurrent(entry)}
                  reduceMotion={reduceMotion}
                  delay={index * 0.05}
                />
              ))}
            </div>
          </section>

          {/* Tablas de ranking */}
          <section className="grid gap-5 xl:grid-cols-2" aria-label="Ranking detallado">
            {/* Estudiantes */}
            <Card className="min-w-0">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Ranking estudiantil</CardTitle>
                  <CardDescription>Estudiantes activos ordenados por puntos acumulados.</CardDescription>
                </div>
                <Badge variant="secondary" className="mt-0.5 shrink-0 font-mono tabular">
                  {students.length}
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                {students.length === 0 ? (
                  <p className="px-5 pb-6 pt-2 text-sm text-fg-muted">Todavía no hay estudiantes en el ranking.</p>
                ) : (
                  <>
                    <div className="space-y-2.5 p-4 pt-1 md:hidden">
                      {students.map((entry) => {
                        const current = isCurrent(entry)
                        const badges = parseBadges(entry.badges)
                        return (
                          <article
                            key={entry.id}
                            className={cn(
                              'rounded-xl border border-border bg-ink-900/70 p-3.5',
                              current && 'border-signal/25 bg-signal/[0.05]',
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-raised font-mono text-[11px] font-semibold text-fg-soft"
                                  aria-hidden="true"
                                >
                                  {initials(entry.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="flex items-center gap-1.5">
                                    <span className="truncate text-sm font-medium text-fg">{entry.name}</span>
                                    {current && (
                                      <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                                        Tú
                                      </Badge>
                                    )}
                                  </p>
                                  <p className="mt-0.5 text-xs text-fg-muted">
                                    Puesto #{entry.rank} · Nivel {entry.level}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-xs font-medium text-signal-300 tabular">
                                {formatNumber(entry.points)} pts
                              </span>
                            </div>
                            <div className="mt-2.5">
                              <BadgePills badges={badges} />
                            </div>
                          </article>
                        )
                      })}
                    </div>

                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="w-16">Puesto</TableHead>
                            <TableHead>Estudiante</TableHead>
                            <TableHead>Nivel</TableHead>
                            <TableHead className="text-right">Puntos</TableHead>
                            <TableHead>Insignias</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {students.map((entry) => {
                            const current = isCurrent(entry)
                            return (
                              <TableRow key={entry.id} className={cn(current && 'bg-signal/[0.05] hover:bg-signal/[0.07]')}>
                                <TableCell className="font-mono text-xs text-fg-faint tabular">#{entry.rank}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-raised font-mono text-[10px] font-semibold text-fg-soft"
                                      aria-hidden="true"
                                    >
                                      {initials(entry.name)}
                                    </span>
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <span className="truncate text-[13px] font-medium text-fg">{entry.name}</span>
                                      {current && (
                                        <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                                          Tú
                                        </Badge>
                                      )}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="font-mono">
                                    Nivel {entry.level}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs font-medium text-fg tabular">
                                  {formatNumber(entry.points)}
                                </TableCell>
                                <TableCell>
                                  <BadgePills badges={parseBadges(entry.badges)} />
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Técnicos */}
            <Card className="min-w-0">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Técnicos destacados</CardTitle>
                  <CardDescription>Puntos acumulados y tickets resueltos o cerrados asignados.</CardDescription>
                </div>
                <Badge variant="secondary" className="mt-0.5 shrink-0 font-mono tabular">
                  {technicians.length}
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                {technicians.length === 0 ? (
                  <p className="px-5 pb-6 pt-2 text-sm text-fg-muted">Todavía no hay técnicos en el ranking.</p>
                ) : (
                  <>
                    <div className="space-y-2.5 p-4 pt-1 md:hidden">
                      {technicians.map((entry) => {
                        const current = isCurrent(entry)
                        const badges = parseBadges(entry.badges)
                        return (
                          <article
                            key={entry.id}
                            className={cn(
                              'rounded-xl border border-border bg-ink-900/70 p-3.5',
                              current && 'border-signal/25 bg-signal/[0.05]',
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-raised font-mono text-[11px] font-semibold text-fg-soft"
                                  aria-hidden="true"
                                >
                                  {initials(entry.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="flex items-center gap-1.5">
                                    <span className="truncate text-sm font-medium text-fg">{entry.name}</span>
                                    {current && (
                                      <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                                        Tú
                                      </Badge>
                                    )}
                                  </p>
                                  <p className="mt-0.5 text-xs text-fg-muted">
                                    Puesto #{entry.rank} · Nivel {entry.level}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-xs font-medium text-signal-300 tabular">
                                {formatNumber(entry.points)} pts
                              </span>
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                              <BadgePills badges={badges} />
                              <span className="shrink-0 font-mono text-[11px] text-ok tabular">
                                {formatNumber(entry.ticketsResolved)} resueltos
                              </span>
                            </div>
                          </article>
                        )
                      })}
                    </div>

                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="w-16">Puesto</TableHead>
                            <TableHead>Técnico</TableHead>
                            <TableHead className="text-right">Resueltos</TableHead>
                            <TableHead className="text-right">Puntos</TableHead>
                            <TableHead>Insignias</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {technicians.map((entry) => {
                            const current = isCurrent(entry)
                            return (
                              <TableRow key={entry.id} className={cn(current && 'bg-signal/[0.05] hover:bg-signal/[0.07]')}>
                                <TableCell className="font-mono text-xs text-fg-faint tabular">#{entry.rank}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-raised font-mono text-[10px] font-semibold text-fg-soft"
                                      aria-hidden="true"
                                    >
                                      {initials(entry.name)}
                                    </span>
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <span className="truncate text-[13px] font-medium text-fg">{entry.name}</span>
                                      {current && (
                                        <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px] leading-4">
                                          Tú
                                        </Badge>
                                      )}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge variant="success" className="font-mono tabular">
                                    {formatNumber(entry.ticketsResolved)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs font-medium text-fg tabular">
                                  {formatNumber(entry.points)}
                                </TableCell>
                                <TableCell>
                                  <BadgePills badges={parseBadges(entry.badges)} />
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </div>
  )
}
