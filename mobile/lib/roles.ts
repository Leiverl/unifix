export type Role = 'ADMIN' | 'TECHNICIAN' | 'STUDENT'

const roleRoutes: Record<Role, string[]> = {
  ADMIN: ['dashboard', 'report', 'my-tickets', 'analytics', 'qrcodes', 'leaderboard', 'users', 'profile'],
  TECHNICIAN: ['dashboard', 'report', 'my-tickets', 'analytics', 'qrcodes', 'leaderboard', 'profile'],
  STUDENT: ['dashboard', 'report', 'my-tickets', 'leaderboard', 'profile'],
}

const defaultRoutes: Record<Role, string> = {
  ADMIN: 'dashboard',
  TECHNICIAN: 'dashboard',
  STUDENT: 'dashboard',
}

export function allowedTabsForRole(role: Role): string[] {
  return roleRoutes[role] || roleRoutes.STUDENT
}

export function defaultTabForRole(role: Role): string {
  return defaultRoutes[role] || 'dashboard'
}

export function canAccessTab(role: Role, tab: string): boolean {
  return allowedTabsForRole(role).includes(tab)
}

export function canManageTickets(role: Role): boolean {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}

export function canViewAnalytics(role: Role): boolean {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}

export function canViewUsers(role: Role): boolean {
  return role === 'ADMIN'
}

export function canViewQRCodes(role: Role): boolean {
  return role === 'ADMIN' || role === 'TECHNICIAN'
}

export function roleLabel(role: Role): string {
  const labels: Record<Role, string> = {
    ADMIN: 'Administrador',
    TECHNICIAN: 'Técnico',
    STUDENT: 'Estudiante',
  }
  return labels[role] || 'Estudiante'
}

export function roleColor(role: Role): string {
  const colors: Record<Role, string> = {
    ADMIN: '#8b5cf6',
    TECHNICIAN: '#3b82f6',
    STUDENT: '#10b981',
  }
  return colors[role] || '#6b7280'
}
