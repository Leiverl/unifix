export const colors = {
  primary: '#2563eb',
  primaryDark: '#1e40af',
  primaryLight: '#dbeafe',
  secondary: '#f3f4f6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  background: '#f9fafb',
  foreground: '#111827',
  muted: '#9ca3af',
  border: '#e5e7eb',
  card: '#ffffff',
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    OPEN: '#f59e0b',
    IN_PROGRESS: '#3b82f6',
    RESOLVED: '#10b981',
    CLOSED: '#6b7280',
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
