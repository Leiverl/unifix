import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { canViewUsers } from '../../../lib/roles'
import { EmptyState, LoadingState, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'

interface User {
  id: string
  name: string
  email: string
  role: string
  points?: number
  level?: number
  createdAt: string
}

const roleLabels: Record<string, string> = {
  ADMIN: 'Administrador',
  TECHNICIAN: 'Tecnico',
  STUDENT: 'Estudiante',
}

const roleBadgeColors: Record<string, string> = {
  ADMIN: '#b45309',
  TECHNICIAN: '#92400e',
  STUDENT: '#059669',
}

export default function UsersScreen() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    async function checkAccess() {
      const stored = await AsyncStorage.getItem('user')
      const user = stored ? JSON.parse(stored) : null
      if (user && !canViewUsers(user.role)) router.replace('/(main)/dashboard')
    }
    checkAccess()
  }, [router])

  const fetchData = useCallback(async () => {
    try {
      const data = await api.getUsers()
      setUsers(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) return <LoadingState label="Cargando equipo..." />

  return (
    <Screen>
      <ScreenHeader eyebrow="Equipo" title="Usuarios activos" subtitle="Consulta quienes operan el sistema y su nivel de participacion." right={<Text style={styles.count}>{users.length}</Text>} />

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData() }} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <SurfaceCard style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{item.name?.charAt(0)?.toUpperCase() || '?'}</Text></View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cardEmail} numberOfLines={1}>{item.email}</Text>
              </View>
              <View style={[styles.roleBadge, { backgroundColor: roleBadgeColors[item.role] || colors.muted }]}>
                <Text style={styles.roleText}>{roleLabels[item.role] || item.role}</Text>
              </View>
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.footerText}>{item.points ?? 0} pts</Text>
              <Text style={styles.footerText}>Lv. {item.level ?? 1}</Text>
              <Text style={styles.footerText}>{new Date(item.createdAt).toLocaleDateString('es-MX')}</Text>
            </View>
          </SurfaceCard>
        )}
        ListEmptyComponent={<EmptyState icon={<Ionicons name="people-outline" size={28} color={colors.muted} />} title="Sin usuarios registrados" description="Cuando existan usuarios activos del sistema apareceran aqui." />}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 22, fontWeight: '800', color: colors.primary },
  list: { padding: 16, paddingBottom: 32 },
  card: { marginBottom: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: colors.primaryDark },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  cardEmail: { fontSize: 12, color: colors.muted, marginTop: 4 },
  roleBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  roleText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 12 },
  footerText: { fontSize: 12, color: colors.muted },
})
