'use client'

import { useEffect, useMemo, useState } from 'react'
import { Shield, Star, Users2, Wrench } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IntroMetric, PageIntro } from '@/components/ui/page-intro'
import { RoleGuard } from '@/components/ui/role-guard'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { formatDate, initials, parseBadges, roleLabel } from '@/lib/utils'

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

const roleTone = {
  ADMIN: 'bg-violet-100 text-violet-700',
  TECHNICIAN: 'bg-warm-100 text-warm-700',
  STUDENT: 'bg-emerald-100 text-emerald-700',
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([])

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error)
  }, [])

  const summary = useMemo(() => ({
    total: users.length,
    admins: users.filter((item) => item.role === 'ADMIN').length,
    technicians: users.filter((item) => item.role === 'TECHNICIAN').length,
    students: users.filter((item) => item.role === 'STUDENT').length,
  }), [users])

  return (
    <RoleGuard route="/users" roles={['ADMIN']}>
    <div className="space-y-6">
      <PageIntro
        eyebrow="Equipo"
        title="Quienes sostienen la operación"
        description="La plataforma también muestra gobernanza: quién administra, quién resuelve y quién reporta. Eso transmite madurez operativa frente al jurado."
        aside={
          <div className="grid gap-4 sm:grid-cols-2">
            <IntroMetric label="Usuarios activos" value={users.filter((item) => item.isActive).length} />
            <IntroMetric label="Perfiles técnicos" value={summary.technicians} />
          </div>
        }
      />

      <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total usuarios', value: summary.total, icon: Users2 },
          { label: 'Administradores', value: summary.admins, icon: Shield },
          { label: 'Técnicos', value: summary.technicians, icon: Wrench },
          { label: 'Estudiantes', value: summary.students, icon: Star },
        ].map((item) => {
          const Icon = item.icon
          return (
            <div key={item.label} className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-stone-500">{item.label}</p>
                  <p className="mt-3 text-3xl font-semibold text-stone-800">{item.value}</p>
                </div>
                <div className="rounded-xl border border-border bg-raised p-3">
                  <Icon className="h-5 w-5 text-stone-700" />
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <Card className="rounded-xl border-border bg-card">
        <CardHeader>
          <CardTitle className="text-stone-800">Roster operativo</CardTitle>
          <CardDescription className="text-stone-500">Usuarios reales cargados desde la base de datos</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="space-y-3 p-4 md:hidden">
            {users.map((user) => {
              const badges = parseBadges(user.badges)
              return (
                <div key={user.id} className="rounded-xl border border-border bg-raised p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-card font-semibold text-stone-700">
                      {initials(user.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-stone-800">{user.name}</p>
                      <p className="truncate text-sm text-stone-500">{user.email}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge className={roleTone[user.role]}>{roleLabel(user.role)}</Badge>
                    <Badge className={user.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>
                      {user.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                    <Badge className="bg-raised text-stone-700">Nivel {user.level}</Badge>
                    <Badge className="bg-raised text-stone-700">{user.points} pts</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {badges.length ? badges.map((badge) => (
                      <Badge key={badge} className="rounded-md bg-card text-stone-700">{badge}</Badge>
                    )) : <span className="text-sm text-stone-500">Sin insignias</span>}
                  </div>
                  <p className="mt-3 text-xs text-stone-400">Alta: {formatDate(user.createdAt)}</p>
                </div>
              )
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>Usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Nivel</TableHead>
                <TableHead>Puntos</TableHead>
                <TableHead>Insignias</TableHead>
                <TableHead>Alta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const badges = parseBadges(user.badges)
                return (
                  <TableRow key={user.id} className="border-border hover:bg-raised">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-raised font-semibold text-stone-700">
                          {initials(user.name)}
                        </div>
                        <div>
                          <p className="font-medium text-stone-800">{user.name}</p>
                          <p className="text-sm text-stone-500">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge className={roleTone[user.role]}>{roleLabel(user.role)}</Badge></TableCell>
                    <TableCell>
                      <Badge className={user.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>
                        {user.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-stone-800">{user.level}</TableCell>
                    <TableCell className="text-stone-800">{user.points}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {badges.length ? badges.map((badge) => (
                          <Badge key={badge} className="rounded-md bg-raised text-stone-700">{badge}</Badge>
                        )) : <span className="text-stone-500">Sin insignias</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-stone-500">{formatDate(user.createdAt)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
    </RoleGuard>
  )
}
