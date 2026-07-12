'use client'

import { useEffect, useMemo, useState } from 'react'
import { Award, Medal, Sparkles, Star, Trophy, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { parseBadges } from '@/lib/utils'

interface LeaderboardEntry {
  id: string
  name: string
  points: number
  level: number
  badges: string[] | string
  ticketsResolved: number
  role: 'STUDENT' | 'TECHNICIAN' | 'ADMIN'
  rank: number
}

const badgeIcon = (name: string) => {
  const key = name.toLowerCase()
  if (key.includes('pionero')) return <Sparkles className="h-4 w-4 text-warm-600" />
  if (key.includes('5000') || key.includes('3000')) return <Trophy className="h-4 w-4 text-amber-600" />
  if (key.includes('2000')) return <Zap className="h-4 w-4 text-emerald-600" />
  return <Award className="h-4 w-4 text-stone-500" />
}

export default function GamificationPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])

  useEffect(() => {
    api.getLeaderboard().then(setEntries).catch(console.error)
  }, [])

  const students = useMemo(() => entries.filter((entry) => entry.role === 'STUDENT'), [entries])
  const technicians = useMemo(() => entries.filter((entry) => entry.role === 'TECHNICIAN'), [entries])
  const podium = useMemo(() => [...entries].sort((a, b) => b.points - a.points).slice(0, 3), [entries])

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Impulso"
        title="Una capa de engagement que hace que el sistema sí se use"
        description="Gamificación no es adorno aquí: convierte la participación en hábito, incentiva reportes mejores y hace visible el desempeño del soporte técnico."
        aside={
          <div className="grid gap-4 sm:grid-cols-3">
            <IntroMetric label="Podio" value={podium.length} />
            <IntroMetric label="Estudiantes" value={students.length} />
            <IntroMetric label="Técnicos" value={technicians.length} />
          </div>
        }
      />

      <section className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        {podium.map((entry, index) => (
          <div key={entry.id} className={`rounded-xl border border-border p-4 sm:p-5 min-w-0 ${index === 0 ? 'bg-amber-50' : index === 1 ? 'bg-stone-100' : 'bg-orange-50'}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.24em] text-stone-500">Top {index + 1}</p>
                <p className="mt-2 truncate text-2xl font-semibold text-stone-800">{entry.name}</p>
                <p className="mt-1 text-sm text-stone-500">Nivel {entry.level}</p>
              </div>
              <Medal className={`h-8 w-8 ${index === 0 ? 'text-amber-600' : index === 1 ? 'text-stone-500' : 'text-orange-600'}`} />
            </div>
            <p className="mt-5 text-4xl font-semibold text-stone-800">{entry.points}</p>
            <p className="mt-1 text-sm text-stone-600">puntos acumulados</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 grid-cols-1 xl:grid-cols-2">
        <Card className="rounded-xl border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-stone-800">Ranking estudiantil</CardTitle>
            </div>
            <CardDescription className="text-stone-500">Participación, puntos y tracción del sistema</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-3 p-4 md:hidden">
              {students.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border bg-raised p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-stone-500">#{entry.rank}</p>
                      <p className="truncate font-medium text-stone-800">{entry.name}</p>
                    </div>
                    <Badge className="rounded-md bg-card text-stone-700">Nivel {entry.level}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-stone-700">{entry.points} puntos</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {parseBadges(entry.badges).length ? parseBadges(entry.badges).map((badge) => (
                      <span key={badge} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1 text-xs text-stone-700">
                        {badgeIcon(badge)} {badge}
                      </span>
                    )) : <span className="text-sm text-stone-500">Sin insignias</span>}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>#</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Nivel</TableHead>
                  <TableHead>Puntos</TableHead>
                  <TableHead>Insignias</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((entry) => (
                  <TableRow key={entry.id} className="border-border hover:bg-raised">
                    <TableCell className="text-stone-500">{entry.rank}</TableCell>
                    <TableCell className="font-medium text-stone-800">{entry.name}</TableCell>
                    <TableCell><Badge className="rounded-md bg-raised text-stone-700">Nivel {entry.level}</Badge></TableCell>
                    <TableCell className="text-stone-800">{entry.points}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {parseBadges(entry.badges).length ? parseBadges(entry.badges).map((badge) => (
                          <span key={badge} className="inline-flex items-center gap-1 rounded-md border border-border bg-raised px-3 py-1 text-xs text-stone-700">
                            {badgeIcon(badge)} {badge}
                          </span>
                        )) : <span className="text-stone-500">Sin insignias</span>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-warm-600" />
              <CardTitle className="text-stone-800">Técnicos destacados</CardTitle>
            </div>
            <CardDescription className="text-stone-500">Quién resuelve, cuánto resuelve y cómo se reconoce</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-3 p-4 md:hidden">
              {technicians.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border bg-raised p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-stone-500">#{entry.rank}</p>
                      <p className="truncate font-medium text-stone-800">{entry.name}</p>
                    </div>
                    <Badge className="rounded-md bg-warm-100 text-warm-700">{entry.ticketsResolved} resueltos</Badge>
                  </div>
                  <p className="mt-3 text-sm text-stone-700">{entry.points} puntos</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {parseBadges(entry.badges).length ? parseBadges(entry.badges).map((badge) => (
                      <span key={badge} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1 text-xs text-stone-700">
                        {badgeIcon(badge)} {badge}
                      </span>
                    )) : <span className="text-sm text-stone-500">Sin insignias</span>}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>#</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Puntos</TableHead>
                  <TableHead>Resueltos</TableHead>
                  <TableHead>Insignias</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {technicians.map((entry) => (
                  <TableRow key={entry.id} className="border-border hover:bg-raised">
                    <TableCell className="text-stone-500">{entry.rank}</TableCell>
                    <TableCell className="font-medium text-stone-800">{entry.name}</TableCell>
                    <TableCell className="text-stone-800">{entry.points}</TableCell>
                    <TableCell><Badge className="rounded-md bg-warm-100 text-warm-700">{entry.ticketsResolved}</Badge></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {parseBadges(entry.badges).length ? parseBadges(entry.badges).map((badge) => (
                          <span key={badge} className="inline-flex items-center gap-1 rounded-md border border-border bg-raised px-3 py-1 text-xs text-stone-700">
                            {badgeIcon(badge)} {badge}
                          </span>
                        )) : <span className="text-stone-500">Sin insignias</span>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
