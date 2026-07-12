import { useEffect, useState } from 'react'
import { Tabs, useRouter } from 'expo-router'
import { Text, ActivityIndicator, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { colors } from '../../lib/colors'
import { Role, allowedTabsForRole, defaultTabForRole } from '../../lib/roles'

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    dashboard: '📊',
    report: '📷',
    'my-tickets': '📋',
    analytics: '📈',
    qrcodes: '📱',
    leaderboard: '🏆',
    users: '👥',
    profile: '👤',
  }
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{icons[name] || '•'}</Text>
}

interface User {
  id: string
  email: string
  name: string
  role: Role
  points: number
  level: number
}

const allTabs = [
  { name: 'dashboard', title: 'Centro', icon: 'dashboard' },
  { name: 'report', title: 'Reportar', icon: 'report' },
  { name: 'my-tickets', title: 'Tickets', icon: 'my-tickets' },
  { name: 'analytics', title: 'Radar', icon: 'analytics' },
  { name: 'qrcodes', title: 'QR', icon: 'qrcodes' },
  { name: 'leaderboard', title: 'Ranking', icon: 'leaderboard' },
  { name: 'users', title: 'Equipo', icon: 'users' },
  { name: 'profile', title: 'Perfil', icon: 'profile' },
]

export default function MainLayout() {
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

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const role = user?.role || 'STUDENT'
  const allowed = allowedTabsForRole(role)

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 4,
          paddingTop: 4,
          height: 56,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      {allTabs
        .filter((tab) => allowed.includes(tab.name))
        .map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              tabBarIcon: ({ focused }) => <TabIcon name={tab.icon} focused={focused} />,
            }}
          />
        ))}
    </Tabs>
  )
}
