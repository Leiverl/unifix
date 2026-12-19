import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTimeAgo(date: string | Date) {
  const diffMs = Date.now() - new Date(date).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'hace un momento'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  return `hace ${days} d`
}

export function statusColor(status: string) {
  const colors: Record<string, string> = {
    OPEN: 'border-signal/30 bg-signal/10 text-signal-300',
    IN_PROGRESS: 'border-info/30 bg-info/10 text-info',
    RESOLVED: 'border-ok/30 bg-ok/10 text-ok',
    CLOSED: 'border-white/10 bg-white/5 text-fg-muted',
    OK: 'border-ok/30 bg-ok/10 text-ok',
    DAMAGED: 'border-danger/30 bg-danger/10 text-danger',
    MAINTENANCE: 'border-warn/30 bg-warn/10 text-warn',
  }
  return colors[status] || 'border-white/10 bg-white/5 text-fg-muted'
}

export function priorityColor(priority: string) {
  const colors: Record<string, string> = {
    LOW: 'border-white/10 bg-white/5 text-fg-muted',
    MEDIUM: 'border-warn/30 bg-warn/10 text-warn',
    HIGH: 'border-signal/35 bg-signal/10 text-signal-300',
    CRITICAL: 'border-danger/35 bg-danger/10 text-danger',
  }
  return colors[priority] || 'border-white/10 bg-white/5 text-fg-muted'
}

export function roleColor(role: string) {
  const colors: Record<string, string> = {
    ADMIN: 'border-signal/30 bg-signal/10 text-signal-300',
    TECHNICIAN: 'border-info/30 bg-info/10 text-info',
    STUDENT: 'border-ok/30 bg-ok/10 text-ok',
  }
  return colors[role] || 'border-white/10 bg-white/5 text-fg-muted'
}

export function statusLabel(status: string) {
  return {
    OPEN: 'Abierto',
    IN_PROGRESS: 'En progreso',
    RESOLVED: 'Resuelto',
    CLOSED: 'Cerrado',
    OK: 'Operativo',
    DAMAGED: 'Dañado',
    MAINTENANCE: 'Mantenimiento',
  }[status] || status
}

export function priorityLabel(priority: string) {
  return {
    LOW: 'Baja',
    MEDIUM: 'Media',
    HIGH: 'Alta',
    CRITICAL: 'Crítica',
  }[priority] || priority
}

export function roleLabel(role: string) {
  return {
    ADMIN: 'Administrador',
    TECHNICIAN: 'Técnico',
    STUDENT: 'Estudiante',
  }[role] || role
}

export function roomTypeLabel(type: string) {
  return {
    CLASSROOM: 'Aula',
    LABORATORY: 'Laboratorio',
    WORKSHOP: 'Taller',
    OFFICE: 'Oficina',
  }[type] || type
}

export function assetTypeLabel(type: string) {
  return {
    COMPUTER: 'Computadora',
    DESK: 'Pupitre',
    CHAIR: 'Silla',
    PROJECTOR: 'Proyector',
    BOARD: 'Pizarra',
    TABLE: 'Mesa',
    EQUIPMENT: 'Equipo',
    OTHER: 'Otro',
  }[type] || type
}

export function parseBadges(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  if (typeof value !== 'string') return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((chunk) => chunk[0]?.toUpperCase())
    .join('')
}

export function formatCompactNumber(value: number) {
  return new Intl.NumberFormat('es-EC', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}
