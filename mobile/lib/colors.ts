export const colors = {
  primary: '#d97706',
  primaryDark: '#78350f',
  primaryLight: '#fef3c7',
  secondary: '#f0ece7',
  success: '#059669',
  warning: '#f59e0b',
  danger: '#e11d48',
  background: '#f7f4f0',
  foreground: '#1c1917',
  muted: '#78716c',
  border: '#e7e0d8',
  card: '#ffffff',
  raised: '#f3eee8',
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    OPEN: '#f59e0b',
    IN_PROGRESS: '#b45309',
    RESOLVED: '#059669',
    CLOSED: '#78716c',
  }
  return map[status] || '#6b7280'
}

export function priorityColor(priority: string): string {
  const map: Record<string, string> = {
    LOW: '#9ca3af',
    MEDIUM: '#f59e0b',
    HIGH: '#f97316',
    CRITICAL: '#ef4444',
  }
  return map[priority] || '#9ca3af'
}
