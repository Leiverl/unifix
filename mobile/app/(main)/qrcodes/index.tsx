import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { FlatList, RefreshControl, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { API_URL, api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { canViewQRCodes } from '../../../lib/roles'
import { EmptyState, LoadingState, Screen, ScreenHeader, SecondaryButton, SurfaceCard } from '../../../components/ui'

interface Classroom {
  id: string
  name: string
  building?: { name: string }
  floor: number
  type: string
  qrCode: string
}

export default function QRCodesScreen() {
  const router = useRouter()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    async function checkAccess() {
      const stored = await AsyncStorage.getItem('user')
      const user = stored ? JSON.parse(stored) : null
      if (user && !canViewQRCodes(user.role)) router.replace('/(main)/dashboard')
    }
    checkAccess()
  }, [router])

  const fetchData = useCallback(async () => {
    try {
      const data = await api.getClassrooms()
      setClassrooms(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function shareQR(classroom: Classroom) {
    const url = `${API_URL}/qrcode/${classroom.id}`
    await Share.share({
      message: `QR de ${classroom.name}: ${url}`,
      url,
      title: `QR - ${classroom.name}`,
    })
  }

  if (loading) return <LoadingState label="Cargando codigos QR..." />

  return (
    <Screen>
      <ScreenHeader eyebrow="QR" title="Espacios con codigo" subtitle="Comparte o imprime accesos rapidos para cada aula o laboratorio." right={<Text style={styles.count}>{classrooms.length}</Text>} />

      <FlatList
        data={classrooms}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData() }} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <SurfaceCard style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cardMeta}>{item.building?.name || 'Sin edificio'} · Piso {item.floor}</Text>
              </View>
              <View style={styles.typeBadge}><Text style={styles.typeText}>{item.type}</Text></View>
            </View>
            <View style={styles.qrShell}>
              <Ionicons name="qr-code-outline" size={28} color={colors.primaryDark} />
              <Text style={styles.qrLabel}>Codigo QR</Text>
              <Text style={styles.qrId} numberOfLines={1}>{item.qrCode}</Text>
            </View>
            <SecondaryButton label="Compartir QR" onPress={() => shareQR(item)} />
          </SurfaceCard>
        )}
        ListEmptyComponent={<EmptyState icon={<Ionicons name="qr-code-outline" size={28} color={colors.muted} />} title="Sin espacios disponibles" description="Cuando existan aulas o laboratorios registrados apareceran aqui." />}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 22, fontWeight: '800', color: colors.primary },
  list: { padding: 16, paddingBottom: 32 },
  card: { marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  cardMeta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  typeBadge: { backgroundColor: colors.raised, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  typeText: { fontSize: 10, fontWeight: '700', color: colors.foreground },
  qrShell: { alignItems: 'center', paddingVertical: 18, marginBottom: 12, borderRadius: 16, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  qrIcon: { fontSize: 28, color: colors.primaryDark },
  qrLabel: { fontSize: 11, fontWeight: '700', color: colors.muted, marginTop: 6, textTransform: 'uppercase', letterSpacing: 1 },
  qrId: { fontSize: 10, color: colors.muted, marginTop: 6, maxWidth: 180 },
})
