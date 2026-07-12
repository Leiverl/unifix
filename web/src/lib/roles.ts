import type { SessionUser } from '@/lib/api'

export type AppRole = SessionUser['role']

const roleRoutes: Record<AppRole, string[]> = {
  ADMIN: ['/', '/classrooms', '/tickets', '/analytics', '/users', '/gamification', '/qrcodes'],
  TECHNICIAN: ['/', '/classrooms', '/tickets', '/analytics', '/gamification', '/qrcodes'],
  STUDENT: ['/', '/classrooms', '/tickets', '/gamification'],
}

export function allowedRoutesForRole(role: AppRole) {
  return roleRoutes[role]
}

export function canAccessRoute(role: AppRole, pathname: string) {
  const allowed = roleRoutes[role]
  return allowed.some((route) => route === pathname || (route !== '/' && pathname.startsWith(`${route}/`)))
}

export function defaultRouteForRole(role: AppRole) {
  return role === 'STUDENT' ? '/tickets' : '/'
}

export function canManageTickets(role: AppRole) {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}

export function canViewAnalytics(role: AppRole) {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}

export function canManageUsers(role: AppRole) {
  return role === 'ADMIN'
}

export function canUseQrAdmin(role: AppRole) {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}
