const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002/api'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: 'STUDENT' | 'TECHNICIAN' | 'ADMIN'
  points: number
  level: number
  badges: string[]
  isActive: boolean
}

export interface ApiNotification {
  id: string
  title: string
  body: string
  type: string
  read: boolean
  createdAt: string
}

export interface ApiAsset {
  id: string
  classroomId: string
  type: 'COMPUTER' | 'DESK' | 'CHAIR' | 'PROJECTOR' | 'BOARD' | 'TABLE' | 'EQUIPMENT' | 'OTHER'
  label: string
  posX: number
  posY: number
  status: 'OK' | 'DAMAGED' | 'MAINTENANCE'
  icon?: string | null
}

export interface ApiBuilding {
  id: string
  name: string
  code: string
  floors: number
}

export interface ApiClassroom {
  id: string
  name: string
  floor: number
  type: string
  qrCode: string
  building: { name: string }
  _count: { assets: number; tickets: number }
}

type RequestOptions = RequestInit & {
  skipAuth?: boolean
}

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('token') : null
}

function getAuthHeaders(options: RequestOptions) {
  const token = getToken()
  return {
    ...(token && !options.skipAuth ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
}

function getHeaders(options: RequestOptions) {
  return {
    'Content-Type': 'application/json',
    ...getAuthHeaders(options),
  }
}

async function request<T>(path: string, options: RequestOptions = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: getHeaders(options),
    cache: 'no-store',
  })

  const payload = await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !options.skipAuth) {
      localStorage.removeItem('token')
      localStorage.removeItem('session_user')
      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    const message = payload?.message || payload?.error || `API Error: ${res.status}`
    throw new Error(message)
  }

  return payload as T
}

async function requestBlob(path: string, options: RequestOptions = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: getAuthHeaders(options),
    cache: 'no-store',
  })

  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !options.skipAuth) {
      localStorage.removeItem('token')
      localStorage.removeItem('session_user')
      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    const message = await res.text().catch(() => `API Error: ${res.status}`)
    throw new Error(message || `API Error: ${res.status}`)
  }

  return res.blob()
}

export function saveSession(token: string, user: SessionUser) {
  localStorage.setItem('token', token)
  localStorage.setItem('session_user', JSON.stringify(user))
}

export function saveSessionUser(user: SessionUser) {
  localStorage.setItem('session_user', JSON.stringify(user))
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === 'undefined') return null

  const raw = localStorage.getItem('session_user')
  if (!raw) return null

  try {
    return JSON.parse(raw) as SessionUser
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('session_user')
}

export interface PublicStats {
  classrooms: number
  assets: number
  tickets: number
  buildings: number
}

export const api = {
  getPublicStats: () => request<PublicStats>('/health/stats', { skipAuth: true }),
  login: (email: string, password: string) => request<{ user: SessionUser; token: string }>('/auth/login', { method: 'POST', skipAuth: true, body: JSON.stringify({ email, password }) }),
  register: (data: { name: string; email: string; password: string }) => request<{ user: SessionUser; token: string }>('/auth/register', { method: 'POST', skipAuth: true, body: JSON.stringify(data) }),
  getBuildings: () => request<ApiBuilding[]>('/buildings'),
  getClassrooms: (buildingId?: string) => request<ApiClassroom[]>(`/classrooms${buildingId ? `?buildingId=${buildingId}` : ''}`),
  createClassroom: (data: { name: string; buildingId: string; floor: number; type: 'CLASSROOM' | 'LABORATORY' | 'WORKSHOP' | 'OFFICE'; gridWidth?: number; gridHeight?: number }) => request(`/classrooms`, { method: 'POST', body: JSON.stringify(data) }),
  deleteClassroom: (id: string) => request(`/classrooms/${id}`, { method: 'DELETE' }),
  getClassroomMap: (id: string) => request<{ classroom: { id: string; name: string; floor: number; type: string; gridWidth: number; gridHeight: number }; assets: ApiAsset[]; gridWidth: number; gridHeight: number }>(`/classrooms/${id}/map`),
  updateClassroomLayout: (id: string, data: { gridWidth?: number; gridHeight?: number; assets?: Array<{ id: string; posX: number; posY: number }> }) => request<{ classroom: { id: string; name: string; floor: number; type: string; gridWidth: number; gridHeight: number }; assets: ApiAsset[]; gridWidth: number; gridHeight: number }>(`/classrooms/${id}/layout`, { method: 'PUT', body: JSON.stringify(data) }),
  createAsset: (data: { classroomId: string; type: ApiAsset['type']; label: string; posX: number; posY: number; status?: ApiAsset['status']; icon?: string }) => request<ApiAsset>('/assets', { method: 'POST', body: JSON.stringify(data) }),
  updateAsset: (id: string, data: Partial<Pick<ApiAsset, 'type' | 'label' | 'posX' | 'posY' | 'status' | 'icon'>>) => request<ApiAsset>(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAsset: (id: string) => request(`/assets/${id}`, { method: 'DELETE' }),
  getTickets: (query?: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams()
    Object.entries(query || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== '') search.set(key, String(value))
    })
    const suffix = search.toString() ? `?${search.toString()}` : ''
    return request<Array<any>>(`/tickets${suffix}`)
  },
  getMyTickets: () => request<Array<any>>('/tickets/my'),
  createTicket: (data: any) => request('/tickets', { method: 'POST', body: JSON.stringify(data) }),
  updateTicket: (id: string, data: any) => request(`/tickets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getKpis: () => request<any>('/analytics/kpis'),
  getTrends: () => request<Array<any>>('/analytics/trends'),
  getPredictions: () => request<any>('/analytics/predictions'),
  getTopAssets: () => request<Array<any>>('/analytics/top-assets'),
  getLeaderboard: () => request<Array<any>>('/gamification/leaderboard'),
  getMyStats: () => request<any>('/gamification/my-stats'),
  classifyTicket: (text: string) => request<{
    text: string
    tokens: string[]
    detectedAssetType: string
    confidence: number
    detectedPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    priorityConfidence: number
  }>('/ai-classifier/classify', { method: 'POST', body: JSON.stringify({ text }) }),
  getProfile: () => request<SessionUser>('/users/me'),
  updateProfile: (data: { name?: string; email?: string; password?: string }) => request<SessionUser>('/users/me', { method: 'PUT', body: JSON.stringify(data) }),
  getUsers: () => request<Array<any>>('/users'),
  getQrCodeBlob: (id: string) => requestBlob(`/qrcode/${id}`),
  getQrCodeObjectUrl: async (id: string) => URL.createObjectURL(await requestBlob(`/qrcode/${id}`)),
  getNotifications: () => request<ApiNotification[]>('/notifications'),
  getUnreadCount: () => request<{ count: number }>('/notifications/unread-count'),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PUT' }),
  markNotificationRead: (id: string) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  deleteNotification: (id: string) => request(`/notifications/${id}`, { method: 'DELETE' }),
}
