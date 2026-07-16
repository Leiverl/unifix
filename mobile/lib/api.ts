import AsyncStorage from '@react-native-async-storage/async-storage'

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3002/api'

async function request(path: string, options: RequestInit = {}) {
  const token = await AsyncStorage.getItem('token')
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  if (!res.ok) throw new Error(`Error: ${res.statusText}`)
  return res.json()
}

export const api = {
  login: (email: string, password: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (data: any) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getBuildings: () => request('/buildings'),
  getClassrooms: (buildingId?: string) => request(`/classrooms${buildingId ? `?buildingId=${buildingId}` : ''}`),
  getClassroomMap: (id: string) => request(`/classrooms/${id}/map`),
  getAssets: (classroomId?: string) => request(`/assets${classroomId ? `?classroomId=${classroomId}` : ''}`),
  createTicket: (data: any) => request('/tickets', { method: 'POST', body: JSON.stringify(data) }),
  getMyTickets: () => request('/tickets/my'),
  getTickets: () => request('/tickets'),
  updateTicket: (id: string, data: any) => request(`/tickets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getKpis: () => request('/analytics/kpis'),
  getTrends: () => request('/analytics/trends'),
  getTopAssets: () => request('/analytics/top-assets'),
  getLeaderboard: () => request('/gamification/leaderboard'),
  getMyStats: () => request('/gamification/my-stats'),
  getUsers: () => request('/users'),
  getNotifications: () => request('/notifications'),
  getUnreadCount: () => request('/notifications/unread-count'),
  registerPushToken: (token: string, platform: string) => request('/notifications/push-token', { method: 'POST', body: JSON.stringify({ token, platform }) }),
  removePushToken: (token: string) => request('/notifications/push-token', { method: 'DELETE', body: JSON.stringify({ token }) }),
  classifyTicket: (text: string) => request('/ai-classifier/classify', { method: 'POST', body: JSON.stringify({ text }) }),
}
