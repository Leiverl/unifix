import { useState, useEffect } from 'react'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Role, canAccessTab, defaultTabForRole } from './roles'

interface User {
  id: string
  email: string
  name: string
  role: Role
  points: number
  level: number
}

export function useAuthGuard() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const token = await AsyncStorage.getItem('token')
        const stored = await AsyncStorage.getItem('user')
        if (!token || !stored) {
          router.replace('/(auth)/login')
          return
        }
        setUser(JSON.parse(stored))
      } catch {
        router.replace('/(auth)/login')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  function checkAccess(tab: string): boolean {
    if (!user) return false
    if (!canAccessTab(user.role, tab)) {
      const fallback = defaultTabForRole(user.role)
      router.replace(`/(main)/${fallback}`)
      return false
    }
    return true
  }

  return { user, loading, checkAccess }
}

export function useRole() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const stored = await AsyncStorage.getItem('user')
        if (stored) setUser(JSON.parse(stored))
      } catch {}
    }
    load()
  }, [])

  return { user, role: user?.role || 'STUDENT' as Role }
}
