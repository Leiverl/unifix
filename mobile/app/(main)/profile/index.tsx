import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { LoadingState, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'
import { unregisterDevicePush } from '../../../lib/push-notifications'

interface UserStats {
  points: number
  level: number
  ticketsReported: number
  badges: { id: string; name: string; icon: string; description?: string }[]
}

interface User {
  name: string
  email: string
  role: string
}

interface NotificationItem {
  id: string
  title: string
  body: string
  read: boolean
}

export default function ProfileScreen() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<UserStats | null>(null)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const stored = await AsyncStorage.getItem('user')
        if (stored) setUser(JSON.parse(stored))
        const [s, unread, recent] = await Promise.all([
          api.getMyStats(),
          api.getUnreadCount().catch(() => ({ count: 0 })),
          api.getNotifications().catch(() => []),
        ])
        setStats(s)
        setUnreadCount(unread.count || 0)
        setNotifications(Array.isArray(recent) ? recent.slice(0, 3) : [])
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleLogout() {
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: async () => {
          await unregisterDevicePush().catch(() => null)
          await AsyncStorage.multiRemove(['token', 'user'])
          router.replace('/(auth)/login')
        },
      },
    ])
  }

  if (loading) {
    return <LoadingState label="Cargando perfil..." />
  }

  const roleLabels: Record<string, string> = {
    STUDENT: 'Estudiante',
    TECHNICIAN: 'Técnico',
    ADMIN: 'Administrador',
  }

  return (
    <Screen>
      <ScreenHeader eyebrow="Perfil" title="Tu cuenta" subtitle="Tus puntos, nivel y datos de la cuenta." />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={styles.name}>{user?.name || 'Usuario'}</Text>
        <Text style={styles.email}>{user?.email || ''}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{roleLabels[user?.role || ''] || user?.role || 'Estudiante'}</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.ticketsReported || 0}</Text>
          <Text style={styles.statLabel}>Reportes</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.points || 0}</Text>
          <Text style={styles.statLabel}>Puntos</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.level || 1}</Text>
          <Text style={styles.statLabel}>Nivel</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.badges?.length || 0}</Text>
          <Text style={styles.statLabel}>Insignias</Text>
        </View>
      </View>

      {stats?.badges && stats.badges.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Insignias</Text>
          <View style={styles.badgesGrid}>
            {stats.badges.map((b) => (
              <SurfaceCard key={b.id} style={styles.badgeItem}>
                <Text style={styles.badgeIcon}>{b.icon || '🏅'}</Text>
                <Text style={styles.badgeName}>{b.name}</Text>
              </SurfaceCard>
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.notificationsHeader}>
          <Text style={styles.sectionTitle}>Notificaciones</Text>
          <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{unreadCount}</Text></View>
        </View>
        {notifications.length > 0 ? (
          <View style={styles.notificationsList}>
            {notifications.map((notification) => (
              <SurfaceCard key={notification.id} style={styles.notificationCard}>
                <Text style={styles.notificationTitle}>{notification.title}</Text>
                <Text style={styles.notificationBody} numberOfLines={2}>{notification.body}</Text>
              </SurfaceCard>
            ))}
          </View>
        ) : (
          <SurfaceCard style={styles.notificationCard}>
            <Text style={styles.notificationTitle}>Sin actividad reciente</Text>
            <Text style={styles.notificationBody}>Cuando existan alertas nuevas o cambios en tus tickets apareceran aqui.</Text>
          </SurfaceCard>
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
      </TouchableOpacity>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  profileHeader: {
    backgroundColor: colors.card,
    paddingVertical: 32,
    alignItems: 'center',
    margin: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.foreground,
  },
  email: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
  },
  roleBadge: {
    marginTop: 10,
    backgroundColor: colors.raised,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
  },
  roleText: {
    color: colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 12,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeItem: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    width: 80,
  },
  badgeIcon: {
    fontSize: 28,
  },
  badgeName: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  notificationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  unreadBadge: {
    minWidth: 28,
    borderRadius: 999,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  unreadBadgeText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },
  notificationsList: {
    gap: 10,
  },
  notificationCard: {
    marginTop: 0,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  notificationBody: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  logoutBtn: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.danger,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
})
