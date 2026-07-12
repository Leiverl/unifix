import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString('es-EC')
}

export function statusColor(status: string) {
  const colors: Record<string, string> = {
    OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
    IN_PROGRESS: 'bg-warm-50 text-warm-700 border-warm-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CLOSED: 'bg-stone-100 text-stone-600 border-stone-200',
  }
  return colors[status] || 'bg-stone-100 text-stone-600'
}

export function priorityColor(priority: string) {
  const colors: Record<string, string> = {
    LOW: 'bg-stone-100 text-stone-600 border-stone-200',
    MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
    HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  }
  return colors[priority] || 'bg-stone-100 text-stone-600'
}

export function statusLabel(status: string) {
  return {
    OPEN: 'Abierto',
    IN_PROGRESS: 'En progreso',
    RESOLVED: 'Resuelto',
    CLOSED: 'Cerrado',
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
