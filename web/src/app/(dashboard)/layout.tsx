'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  BarChart3,
  Bell,
  Building2,
  CheckCheck,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Save,
  ShieldCheck,
  Ticket,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { api, ApiNotification, clearSession, getSessionUser, saveSessionUser, SessionUser } from '@/lib/api'
import { allowedRoutesForRole, canAccessRoute, defaultRouteForRole } from '@/lib/roles'
import { useSocketNotifications } from '@/lib/socket'
import { cn, formatCompactNumber, formatTimeAgo, initials, roleLabel } from '@/lib/utils'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toaster'
import { Button } from '@/components/ui/button'
import { ThemeSwitcher } from '@/components/theme-switcher'
import { useDialogFocus } from '@/lib/use-dialog-focus'

const navItems = [
  { href: '/', label: 'Inicio', icon: LayoutDashboard },
  { href: '/classrooms', label: 'Aulas', icon: Building2 },
  { href: '/tickets', label: 'Incidentes', icon: Ticket },
  { href: '/analytics', label: 'Analítica', icon: BarChart3 },
  { href: '/users', label: 'Usuarios', icon: Users },
  { href: '/gamification', label: 'Logros', icon: Trophy },
  { href: '/qrcodes', label: 'Códigos QR', icon: ShieldCheck },
]

const easeOut = [0.23, 1, 0.32, 1] as const

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()
  const reduceMotion = useReducedMotion()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [ready, setReady] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' })
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const notificationsTriggerRef = useRef<HTMLButtonElement>(null)
  const notificationsPanelRef = useRef<HTMLDivElement>(null)
  const profileTriggerRef = useRef<HTMLButtonElement>(null)
  const profilePanelRef = useRef<HTMLDivElement>(null)

  const closePopovers = useCallback(() => {
    setNotificationsOpen(false)
    setProfileOpen(false)
  }, [])
  const closeMobileMenu = useCallback(() => setMobileMenu(false), [])

  useDialogFocus(mobileMenu, closeMobileMenu, drawerRef, menuTriggerRef)
  useDialogFocus(notificationsOpen, closePopovers, notificationsPanelRef, notificationsTriggerRef)
  useDialogFocus(profileOpen, closePopovers, profilePanelRef, profileTriggerRef)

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

  const currentNav = useMemo(() => filteredNavItems.find((item) => item.href === pathname), [filteredNavItems, pathname])
  const hasRouteAccess = useMemo(() => (user ? canAccessRoute(user.role, pathname) : false), [pathname, user])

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

  useEffect(() => {
    setMobileMenu(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!user) return
    setProfileForm({ name: user.name, email: user.email, password: '' })
  }, [user])

  useEffect(() => {
    if (!mobileMenu) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileMenu])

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
    setNotificationsError(false)
    api.getNotifications()
      .then((items) => setNotifications(items))
      .catch(() => { setNotifications([]); setNotificationsError(true) })
      .finally(() => setNotificationsLoading(false))
  }, [notificationsOpen, user])

  const handleLogout = useCallback(() => {
    clearSession()
    router.replace('/login')
    setLogoutDialogOpen(false)
  }, [router])

  const handleLogoutDialogOpenChange = useCallback((open: boolean) => {
    setLogoutDialogOpen(open)
    if (!open) {
      window.setTimeout(() => profileTriggerRef.current?.focus({ preventScroll: true }), 60)
    }
  }, [])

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
      setProfileFeedback({ type: 'success', text: 'Perfil actualizado correctamente.' })
      toast({ title: 'Perfil actualizado', variant: 'success' })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo actualizar el perfil.'
      setProfileFeedback({ type: 'error', text: msg })
      toast({ title: 'Error al actualizar', description: msg, variant: 'error' })
    } finally {
      setProfileSaving(false)
    }
  }, [profileForm.email, profileForm.name, profileForm.password, toast])

  const handleMarkAllRead = useCallback(async () => {
    try {
      await api.markAllNotificationsRead()
      setNotifications((current) => current.map((item) => ({ ...item, read: true })))
      setUnreadCount(0)
      toast({ title: 'Todo leído', description: 'Todas las notificaciones fueron marcadas como leídas.', variant: 'success' })
    } catch {
      toast({ title: 'No se pudo actualizar', description: 'Intenta nuevamente en unos segundos.', variant: 'error' })
    }
  }, [toast])

  const handleMarkRead = useCallback(async (id: string) => {
    try {
      await api.markNotificationRead(id)
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item))
      setUnreadCount((current) => Math.max(0, current - 1))
    } catch {
      toast({ title: 'No se pudo marcar como leída', variant: 'error' })
    }
  }, [toast])

  const handleDeleteNotification = useCallback(async (id: string) => {
    const target = notifications.find((item) => item.id === id)
    try {
      await api.deleteNotification(id)
      setNotifications((current) => current.filter((item) => item.id !== id))
      if (target && !target.read) {
        setUnreadCount((current) => Math.max(0, current - 1))
      }
      toast({ title: 'Notificación eliminada', variant: 'info' })
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'error' })
    }
  }, [notifications, toast])

  if (!ready || !user || !hasRouteAccess) {
    const isReady = ready && user
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-ink-950">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-sm text-fg-muted">
          <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-signal border-t-transparent" aria-hidden="true" />
          {isReady ? 'Redirigiendo…' : 'Cargando tu sesión…'}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] bg-ink-950 bg-signal-glow bg-no-repeat lg:flex">
      <a
        href="#contenido"
        className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-xl bg-signal px-4 py-2 text-sm font-semibold text-on-signal shadow-popover transition-transform duration-200 ease-out-expo focus:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
      >
        Saltar al contenido
      </a>

      <ConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={handleLogoutDialogOpenChange}
        title="Cerrar sesión"
        description="¿Seguro que quieres salir? Se borrarán tus credenciales locales en este dispositivo."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleLogout}
      />

      {/* Sidebar escritorio */}
      <aside className="print-hide hidden lg:flex lg:w-[248px] lg:shrink-0 lg:flex-col lg:border-r lg:border-subtle lg:bg-ink-900/70">
        <div className="sticky top-0 flex h-[100dvh] flex-col px-4 py-5">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-2 py-1.5" aria-label="UniFix TI — Inicio">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-signal/30 bg-signal/10 text-signal-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-[17px] font-semibold leading-none tracking-tight text-fg">UniFix TI</span>
              <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">FIC · UTMACH</span>
            </span>
          </Link>

          <Link
            href="/classrooms"
            className="btn-press focus-ring mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-signal text-sm font-semibold text-on-signal hover:bg-signal-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Reportar incidencia
          </Link>

          <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Navegación principal">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'focus-ring group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150',
                    active ? 'bg-hover font-semibold text-fg' : 'text-fg-muted hover:bg-hover hover:text-fg',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-signal"
                      transition={{ duration: reduceMotion ? 0 : 0.2, ease: easeOut }}
                    />
                  )}
                  <Icon className={cn('h-[18px] w-[18px]', active ? 'text-signal-300' : 'text-fg-faint group-hover:text-fg-soft')} aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="mt-4 rounded-2xl border border-subtle bg-card p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 font-mono text-[11px] font-semibold text-signal-300">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-fg">{user.name}</p>
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.1em] text-fg-faint">{roleLabel(user.role)}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-subtle pt-3 text-[11px] text-fg-muted">
              <span className="font-mono tabular">Nivel {user.level}</span>
              <span className="font-mono text-signal-300 tabular">{formatCompactNumber(user.points)} pts</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Header + contenido */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print-hide sticky top-0 z-40 border-b border-subtle bg-ink-950/80 backdrop-blur-xl">
          <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                ref={menuTriggerRef}
                type="button"
                onClick={() => setMobileMenu(true)}
                className="focus-ring btn-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-fg-soft hover:bg-hover lg:hidden"
                aria-label="Abrir menú"
                aria-expanded={mobileMenu}
                aria-haspopup="dialog"
                aria-controls="mobile-menu-dialog"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2 lg:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/10 text-signal-300">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="hidden whitespace-nowrap font-display text-sm font-semibold text-fg min-[460px]:inline">UniFix TI</span>
              </div>
              <div className="hidden min-w-0 lg:block">
                <p className="truncate font-display text-[15px] font-semibold tracking-tight text-fg">{currentNav?.label || 'UniFix TI'}</p>
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-fg-faint">
                  {new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <ThemeSwitcher />
              <button
                ref={notificationsTriggerRef}
                type="button"
                onClick={() => {
                  setNotificationsOpen((current) => !current)
                  setProfileOpen(false)
                }}
                className="focus-ring btn-press relative flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-fg-muted transition-colors hover:border-border hover:bg-card hover:text-fg"
                aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} sin leer)` : ''}`}
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                aria-controls="notifications-dialog"
              >
                <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-signal px-1 font-mono text-[9px] font-bold text-on-signal">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                ref={profileTriggerRef}
                type="button"
                onClick={() => {
                  setProfileOpen((current) => !current)
                  setNotificationsOpen(false)
                  setProfileFeedback(null)
                }}
                className="focus-ring btn-press flex h-10 items-center gap-2 rounded-xl border border-border bg-card pl-1.5 pr-2.5 text-left transition-colors hover:border-fg-faint/40 hover:bg-raised"
                aria-label={`Perfil de ${user.name}`}
                aria-expanded={profileOpen}
                aria-haspopup="dialog"
                aria-controls="profile-dialog"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-signal/10 font-mono text-[10px] font-bold text-signal-300">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[140px] sm:block">
                  <span className="block truncate text-xs font-semibold leading-none text-fg">{user.name}</span>
                  <span className="mt-1 block truncate font-mono text-[9px] uppercase tracking-[0.1em] text-fg-faint">
                    {roleLabel(user.role)} · {formatCompactNumber(user.points)} pts
                  </span>
                </span>
                <ChevronRight className={cn('hidden h-3.5 w-3.5 text-fg-faint transition-transform sm:block', profileOpen && 'rotate-90')} aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {(notificationsOpen || profileOpen) && (
          <div
            className="fixed inset-0 z-30 animate-fade-in"
            onClick={() => { setNotificationsOpen(false); setProfileOpen(false) }}
            aria-hidden="true"
          />
        )}

        <div className="flex w-full min-w-0 flex-1 flex-col">
          <main id="contenido" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <motion.div
              key={pathname}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: easeOut }}
              className="mx-auto w-full max-w-[1280px]"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>

      {/* Drawer móvil */}
      <AnimatePresence>
        {mobileMenu && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
              onClick={() => setMobileMenu(false)}
            />
            <motion.aside
              ref={drawerRef}
              id="mobile-menu-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              tabIndex={-1}
              initial={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={reduceMotion ? { duration: 0.15 } : { duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-border bg-ink-900 p-4 shadow-popover"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-signal/30 bg-signal/10 text-signal-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-fg">UniFix TI</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-fg-faint">FIC · UTMACH</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenu(false)}
                  className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl text-fg-muted hover:bg-hover hover:text-fg"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <Link
                href="/classrooms"
                className="btn-press mt-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-signal text-sm font-semibold text-on-signal hover:bg-signal-400"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Reportar incidencia
              </Link>

              <nav className="mt-5 flex flex-1 flex-col gap-1" aria-label="Navegación móvil">
                {filteredNavItems.map((item) => {
                  const Icon = item.icon
                  const active = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors',
                        active ? 'bg-hover font-semibold text-fg' : 'text-fg-muted hover:bg-hover hover:text-fg',
                      )}
                    >
                      <Icon className={cn('h-[18px] w-[18px]', active ? 'text-signal-300' : 'text-fg-faint')} aria-hidden="true" />
                      {item.label}
                    </Link>
                  )
                })}
              </nav>

              <div className="rounded-2xl border border-subtle bg-card p-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 font-mono text-[11px] font-semibold text-signal-300">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
                    <p className="text-[11px] text-fg-faint">{roleLabel(user.role)} · Nivel {user.level}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setMobileMenu(false); setLogoutDialogOpen(true) }}
                  className="focus-ring btn-press mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border text-xs font-medium text-fg-soft hover:bg-hover"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Cerrar sesión
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Popover notificaciones */}
      <AnimatePresence>
        {notificationsOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: easeOut }}
            style={{ transformOrigin: 'top right' }}
            ref={notificationsPanelRef}
            id="notifications-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Notificaciones"
            tabIndex={-1}
            className="fixed right-3 top-[68px] z-50 w-[min(400px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-ink-850 shadow-popover focus:outline-none sm:right-5"
          >
            <div className="flex items-center justify-between border-b border-subtle px-4 py-3.5">
              <div>
                <p className="font-display text-sm font-semibold text-fg">Notificaciones</p>
                <p className="text-[11px] text-fg-faint">{unreadCount > 0 ? `${unreadCount} sin leer` : 'Todo al día'}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0}
                  className="focus-ring flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-signal-300 transition-colors hover:bg-signal/10 disabled:opacity-40"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Marcar todo
                </button>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-fg-faint hover:bg-hover hover:text-fg"
                  aria-label="Cerrar notificaciones"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="max-h-[min(420px,70dvh)] overflow-y-auto p-2.5 scroll-thin">
              {notificationsLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="animate-pulse rounded-xl border border-subtle bg-subtle/60 p-3.5">
                      <div className="h-3 w-2/3 rounded bg-ink-700" />
                      <div className="mt-2 h-3 w-full rounded bg-hover" />
                      <div className="mt-2 h-2.5 w-1/4 rounded bg-hover" />
                    </div>
                  ))}
                </div>
              ) : notificationsError ? (
                <div className="rounded-xl border border-danger/20 bg-danger/[0.06] p-4 text-center">
                  <p className="text-sm font-medium text-fg">No se pudieron cargar las notificaciones</p>
                  <button
                    type="button"
                    onClick={() => { setNotificationsOpen(false); setNotificationsOpen(true) }}
                    className="focus-ring mt-2 text-xs font-semibold text-signal-300 hover:underline"
                  >
                    Reintentar
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                  <Bell className="mx-auto h-5 w-5 text-fg-faint" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-fg-soft">Sin notificaciones</p>
                  <p className="mt-1 text-xs text-fg-muted">Aquí verás la actividad de tus incidentes.</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={cn(
                        'rounded-xl border p-3.5 transition-colors',
                        notification.read ? 'border-transparent bg-transparent' : 'border-signal/20 bg-signal/[0.06]',
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        {!notification.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />}
                        <div className="min-w-0 flex-1">
                          <p className={cn('text-[13px] leading-snug', notification.read ? 'text-fg-soft' : 'font-semibold text-fg')}>
                            {notification.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-fg-muted">{notification.body}</p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <p className="font-mono text-[10px] text-fg-faint">{formatTimeAgo(notification.createdAt)}</p>
                            <div className="flex items-center gap-1">
                              {!notification.read && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(notification.id)}
                                  className="focus-ring min-h-9 rounded-lg px-2.5 py-2 text-[11px] font-medium text-ok hover:bg-ok/10"
                                >
                                  Marcar leída
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteNotification(notification.id)}
                                className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-fg-faint hover:bg-danger/10 hover:text-danger"
                                aria-label={`Eliminar notificación: ${notification.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popover perfil */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: easeOut }}
            style={{ transformOrigin: 'top right' }}
            ref={profilePanelRef}
            id="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Editar perfil"
            tabIndex={-1}
            className="fixed right-3 top-[68px] z-50 w-[min(400px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-ink-850 shadow-popover focus:outline-none sm:right-5"
          >
            <div className="flex items-center justify-between border-b border-subtle px-4 py-3.5">
              <div>
                <p className="font-display text-sm font-semibold text-fg">Mi perfil</p>
                <p className="text-[11px] text-fg-faint">{roleLabel(user.role)} · Nivel {user.level} · {formatCompactNumber(user.points)} pts</p>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-fg-faint hover:bg-hover hover:text-fg"
                aria-label="Cerrar perfil"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[min(520px,75dvh)] space-y-4 overflow-y-auto p-4 scroll-thin">
              <div className="flex items-center gap-3 rounded-xl border border-subtle bg-ink-900 p-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-signal/25 bg-signal/10 font-mono text-xs font-bold text-signal-300">
                  {initials(user.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
                  <p className="truncate text-xs text-fg-muted">{user.email}</p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-fg-soft">Nombre</span>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((current) => ({ ...current, name: e.target.value }))}
                    className="field"
                    autoComplete="name"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-fg-soft">Correo</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" aria-hidden="true" />
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm((current) => ({ ...current, email: e.target.value }))}
                      className="field pl-10"
                      autoComplete="email"
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-fg-soft">Nueva contraseña</span>
                  <input
                    type="password"
                    value={profileForm.password}
                    onChange={(e) => setProfileForm((current) => ({ ...current, password: e.target.value }))}
                    placeholder="Opcional"
                    className="field"
                    autoComplete="new-password"
                  />
                </label>
              </div>

              {profileFeedback && (
                <p
                  role="status"
                  className={cn(
                    'rounded-lg border px-3 py-2 text-xs',
                    profileFeedback.type === 'success'
                      ? 'border-ok/25 bg-ok/10 text-ok'
                      : 'border-danger/25 bg-danger/10 text-danger',
                  )}
                >
                  {profileFeedback.text}
                </p>
              )}

              <Button
                className="w-full"
                onClick={handleProfileSave}
                disabled={profileSaving || !profileForm.name.trim() || !profileForm.email.trim()}
              >
                {profileSaving ? (
                  <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-on-signal/25 border-t-on-signal" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {profileSaving ? 'Guardando…' : 'Guardar perfil'}
              </Button>

              <button
                type="button"
                onClick={() => { setProfileOpen(false); setLogoutDialogOpen(true) }}
                className="focus-ring btn-press flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium text-fg-soft hover:border-danger/30 hover:bg-danger/[0.06] hover:text-danger"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
