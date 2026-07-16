'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bell,
  Building2,
  CheckCheck,
  Mail,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  QrCode,
  Radar,
  Save,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import { api, ApiNotification, clearSession, getSessionUser, saveSessionUser, SessionUser } from '@/lib/api'
import { allowedRoutesForRole, canAccessRoute, canViewAnalytics, defaultRouteForRole } from '@/lib/roles'
import { getSocket, joinUserRoom, useSocketNotifications } from '@/lib/socket'
import { cn, formatCompactNumber, initials, roleLabel } from '@/lib/utils'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toaster'

const navItems = [
  { href: '/', label: 'Centro', icon: LayoutDashboard },
  { href: '/classrooms', label: 'Espacios', icon: Building2 },
  { href: '/tickets', label: 'Incidentes', icon: Ticket },
  { href: '/analytics', label: 'Radar', icon: Radar },
  { href: '/users', label: 'Equipo', icon: Users },
  { href: '/gamification', label: 'Impulso', icon: Trophy },
  { href: '/qrcodes', label: 'QR', icon: QrCode },
]

const SidebarCard = memo(function SidebarCard({ label, value, hint, icon: Icon, color }: { label: string; value: string | number; hint: string; icon: typeof Bell; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-card border border-border p-3.5">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white text-sm', color)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-widest text-stone-400 font-medium">{label}</p>
        <p className="text-lg font-bold text-stone-800 leading-tight">{value}</p>
        <p className="text-[11px] text-stone-400 truncate">{hint}</p>
      </div>
    </div>
  )
})

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [ready, setReady] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null)
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' })
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  useEffect(() => {
    const session = getSessionUser()
    if (!session || !localStorage.getItem('token')) {
      router.replace('/login')
      return
    }
    setUser(session)
    setReady(true)
  }, [router])

  useEffect(() => {
    if (!user) return
    api.getUnreadCount()
      .then((res) => setUnreadCount(res.count))
      .catch(() => setUnreadCount(0))
  }, [user])

  const filteredNavItems = useMemo(() => {
    if (!user) return []
    const allowed = new Set(allowedRoutesForRole(user.role))
    return navItems.filter((item) => allowed.has(item.href))
  }, [user])

  const hasRouteAccess = useMemo(() => (user ? canAccessRoute(user.role, pathname) : false), [pathname, user])
  const activeLabel = useMemo(() => filteredNavItems.find((item) => item.href === pathname)?.label || 'Centro', [filteredNavItems, pathname])

  useEffect(() => {
    if (!user) return
    if (!hasRouteAccess) {
      const fallback = defaultRouteForRole(user.role)
      if (typeof window !== 'undefined' && window.location.pathname !== fallback) {
        window.location.replace(fallback)
        return
      }
      router.replace(fallback)
    }
  }, [hasRouteAccess, pathname, router, user])

  useEffect(() => { setMobileMenu(false) }, [pathname])

  useEffect(() => {
    if (!user) return
    setProfileForm({ name: user.name, email: user.email, password: '' })
  }, [user])

  useEffect(() => {
    if (!user) return
    joinUserRoom(user.id)
  }, [user])

  useSocketNotifications(
    useCallback((notification: ApiNotification) => {
      setNotifications((current) => [notification, ...current])
      setUnreadCount((current) => current + 1)
      toast({ title: notification.title, description: notification.body, variant: 'info' })
    }, [toast]),
  )

  useEffect(() => {
    if (!notificationsOpen || !user) return
    setNotificationsLoading(true)
    api.getNotifications()
      .then((items) => setNotifications(items))
      .catch(() => setNotifications([]))
      .finally(() => setNotificationsLoading(false))
  }, [notificationsOpen, user])

  const handleLogout = useCallback(() => {
    clearSession()
    router.replace('/login')
    setLogoutDialogOpen(false)
  }, [router])

  const handleProfileSave = useCallback(async () => {
    setProfileSaving(true)
    setProfileFeedback(null)

    try {
      const updated = await api.updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        password: profileForm.password.trim() || undefined,
      })

      setUser(updated)
      saveSessionUser(updated)
      setProfileForm((current) => ({ ...current, password: '' }))
      setProfileFeedback('Perfil actualizado correctamente.')
      toast({ title: 'Perfil actualizado', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo actualizar el perfil.'
      setProfileFeedback(msg)
      toast({ title: 'Error al actualizar', description: msg, variant: 'error' })
    } finally {
      setProfileSaving(false)
    }
  }, [profileForm.email, profileForm.name, profileForm.password, toast])

  const handleMarkAllRead = useCallback(async () => {
    await api.markAllNotificationsRead()
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
    setUnreadCount(0)
    toast({ title: 'Todo leído', description: 'Todas las notificaciones fueron marcadas como leídas.', variant: 'success' })
  }, [toast])

  const handleMarkRead = useCallback(async (id: string) => {
    await api.markNotificationRead(id)
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item))
    setUnreadCount((current) => Math.max(0, current - 1))
  }, [])

  const handleDeleteNotification = useCallback(async (id: string) => {
    const target = notifications.find((item) => item.id === id)
    await api.deleteNotification(id)
    setNotifications((current) => current.filter((item) => item.id !== id))
    if (target && !target.read) {
      setUnreadCount((current) => Math.max(0, current - 1))
    }
    toast({ title: 'Notificación eliminada', variant: 'info' })
  }, [notifications, toast])

  if (!ready || !user || !hasRouteAccess) {
    const isReady = ready && user
    return (
      <div className="flex min-h-screen items-center justify-center bg-base text-stone-600">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-6 py-5 text-sm">
          <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-warm-600 border-t-transparent" />
          {isReady ? 'Redirigiendo...' : 'Iniciando...'}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-base">
      <ConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        title="Cerrar sesión"
        description="¿Estás seguro de que quieres cerrar sesión? Se borrarán tus credenciales locales."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleLogout}
      />

      <header className="sticky top-0 z-50 border-b border-border bg-base/95">
        <div className="mx-auto flex h-14 max-w-[1760px] items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenu(!mobileMenu)} className="mr-1 rounded-lg p-1.5 text-stone-400 hover:bg-raised lg:hidden" aria-label={mobileMenu ? 'Cerrar menú' : 'Abrir menú'}>
              {mobileMenu ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warm-600">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-stone-800 leading-none">UniFix TI</p>
              <p className="text-[11px] text-stone-400">FIC - UTMACH</p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-0.5">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition-colors',
                    active
                      ? 'bg-warm-50 text-warm-700 font-medium'
                      : 'text-stone-500 hover:text-stone-800 hover:bg-raised',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setNotificationsOpen((current) => !current)
                setProfileOpen(false)
              }}
              className="relative rounded-lg p-2 text-stone-400 hover:bg-raised hover:text-stone-700 transition-colors"
              aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} sin leer)` : ''}`}
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1.5">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((current) => !current)
                  setNotificationsOpen(false)
                  setProfileFeedback(null)
                }}
                className="flex items-center gap-2 rounded-md pr-1 text-left"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-warm-100 text-[11px] font-bold text-warm-700">
                  {initials(user.name)}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-medium text-stone-800 leading-none">{user.name}</p>
                  <p className="text-[10px] text-stone-400">{roleLabel(user.role)} · {formatCompactNumber(user.points)} pts</p>
                </div>
              </button>
              <button onClick={() => setLogoutDialogOpen(true)} className="ml-1 rounded-md p-1 text-stone-400 hover:bg-raised hover:text-stone-700 transition-colors" aria-label="Cerrar sesión">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {mobileMenu && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-x-0 top-14 z-40 border-b border-border bg-base p-3 shadow-lg lg:hidden"
        >
          <nav className="flex flex-col gap-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    active ? 'bg-warm-50 text-warm-700 font-medium' : 'text-stone-500 hover:bg-raised hover:text-stone-800',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </motion.div>
      )}

      {(notificationsOpen || profileOpen) && <div className="fixed inset-0 z-30 bg-black/10 animate-fade-in" onClick={() => { setNotificationsOpen(false); setProfileOpen(false) }} />}

      {notificationsOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.15 }}
          className="fixed right-4 top-16 z-40 w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-border bg-card shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-stone-800">Notificaciones</p>
              <p className="text-xs text-stone-400">Actividad reciente de tu cuenta</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleMarkAllRead} className="rounded-md px-2 py-1 text-xs text-warm-700 hover:bg-warm-50">
                <CheckCheck className="mr-1 inline h-3.5 w-3.5" /> Marcar todo
              </button>
              <button type="button" onClick={() => setNotificationsOpen(false)} className="rounded-md p-1 text-stone-400 hover:bg-raised hover:text-stone-700">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="max-h-[70vh] overflow-y-auto p-3">
            {notificationsLoading ? (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-raised p-4 text-sm text-stone-500">
                <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-warm-600 border-t-transparent" />
                Cargando notificaciones...
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-stone-400">No tienes notificaciones.</div>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div key={notification.id} className={cn('rounded-xl border p-3', notification.read ? 'border-border bg-card' : 'border-warm-200 bg-warm-50')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-800">{notification.title}</p>
                        <p className="mt-1 text-sm text-stone-500">{notification.body}</p>
                        <p className="mt-2 text-[11px] text-stone-400">{new Date(notification.createdAt).toLocaleString('es-EC')}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {!notification.read && (
                          <button type="button" onClick={() => handleMarkRead(notification.id)} className="rounded-md px-2 py-1 text-xs text-emerald-700 hover:bg-white">
                            Leer
                          </button>
                        )}
                        <button type="button" onClick={() => handleDeleteNotification(notification.id)} className="rounded-md px-2 py-1 text-xs text-rose-700 hover:bg-white">
                          Borrar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {profileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.15 }}
          className="fixed right-4 top-16 z-40 w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-border bg-card shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-stone-800">Editar perfil</p>
              <p className="text-xs text-stone-400">Actualiza tus datos personales</p>
            </div>
            <button type="button" onClick={() => setProfileOpen(false)} className="rounded-md p-1 text-stone-400 hover:bg-raised hover:text-stone-700">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-4 p-4">
            <div className="rounded-xl border border-border bg-raised p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warm-100 font-bold text-warm-700">{initials(user.name)}</div>
                <div>
                  <p className="text-sm font-medium text-stone-800">{roleLabel(user.role)}</p>
                  <p className="text-xs text-stone-400">Nivel {user.level} · {formatCompactNumber(user.points)} pts</p>
                </div>
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-wider text-stone-400">Nombre</span>
              <input value={profileForm.name} onChange={(e) => setProfileForm((current) => ({ ...current, name: e.target.value }))} className="h-11 w-full rounded-xl border border-border bg-raised px-3 text-sm text-stone-800 outline-none focus:border-warm-400" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-wider text-stone-400">Correo</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input value={profileForm.email} onChange={(e) => setProfileForm((current) => ({ ...current, email: e.target.value }))} className="h-11 w-full rounded-xl border border-border bg-raised pl-10 pr-3 text-sm text-stone-800 outline-none focus:border-warm-400" />
              </div>
            </label>
            <label className="block space-y-1">
              <span className="text-xs uppercase tracking-wider text-stone-400">Nueva contraseña</span>
              <div className="relative">
                <Pencil className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input type="password" value={profileForm.password} onChange={(e) => setProfileForm((current) => ({ ...current, password: e.target.value }))} placeholder="Opcional" className="h-11 w-full rounded-xl border border-border bg-raised pl-10 pr-3 text-sm text-stone-800 outline-none focus:border-warm-400" />
              </div>
            </label>
            {profileFeedback && <p className="text-sm text-stone-600">{profileFeedback}</p>}
            <button type="button" onClick={handleProfileSave} disabled={profileSaving || !profileForm.name.trim() || !profileForm.email.trim()} className="flex h-11 w-full items-center justify-center rounded-xl bg-warm-600 text-sm font-medium text-white hover:bg-warm-500 disabled:opacity-60 transition-colors">
              {profileSaving ? (
                <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {profileSaving ? 'Guardando...' : 'Guardar perfil'}
            </button>
          </div>
        </motion.div>
      )}

      <div className="mx-auto max-w-[1760px] px-4 py-6 lg:px-6">
        <div className="flex gap-5 xl:gap-4">
          <aside className="hidden xl:block w-56 shrink-0 space-y-3 2xl:w-52">
            <SidebarCard label="Alertas" value={unreadCount} hint="Sin leer en tu bandeja" icon={Bell} color="bg-rose-500/90" />
            <SidebarCard label="Rol" value={roleLabel(user.role)} hint="Perfil activo" icon={Wrench} color="bg-warm-600" />
            <SidebarCard label="Nivel" value={user.level} hint={`${formatCompactNumber(user.points)} puntos`} icon={Trophy} color="bg-amber-500/80" />

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-[10px] uppercase tracking-widest text-warm-600 font-medium mb-3">Atajos</p>
              <div className="space-y-1">
                <Link href="/tickets" className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-raised hover:text-stone-900 transition-colors">
                  Incidentes <span className="text-stone-400 text-xs">&rarr;</span>
                </Link>
                <Link href="/classrooms" className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-raised hover:text-stone-900 transition-colors">
                  Espacios <span className="text-stone-400 text-xs">&rarr;</span>
                </Link>
                {canViewAnalytics(user.role) && (
                  <Link href="/analytics" className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-raised hover:text-stone-900 transition-colors">
                    Radar <span className="text-stone-400 text-xs">&rarr;</span>
                  </Link>
                )}
              </div>
            </div>
          </aside>

          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="min-w-0 flex-1"
          >
            {children}
          </motion.main>
        </div>
      </div>
    </div>
  )
}
