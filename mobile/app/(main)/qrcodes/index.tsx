import { useState, useEffect, useCallback } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator, Share } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { Role, canViewQRCodes } from '../../../lib/roles'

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
      if (stored) {
        const user = JSON.parse(stored)
        if (!canViewQRCodes(user.role)) {
          router.replace('/(main)/dashboard')
          return
        }
      }
    }
    checkAccess()
  }, [])

  const fetchData = useCallback(async () => {
    try {
      const data = await api.getClassrooms()
      setClassrooms(Array.isArray(data) ? data : [])
    } catch {} finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  function onRefresh() {
    setRefreshing(true)
    fetchData()
  }

  async function shareQR(classroom: Classroom) {
    const url = `http://localhost:3002/api/qrcode/${classroom.id}`
    try {
      await Share.share({
        message: `QR de ${classroom.name}: ${url}`,
        url,
        title: `QR - ${classroom.name}`,
      })
    } catch {}
  }

  function renderItem({ item }: { item: Classroom }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.cardMeta}>
              {item.building?.name || '—'} · Piso {item.floor}
            </Text>
          </View>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{item.type}</Text>
          </View>
        </View>

        <View style={styles.qrSection}>
          <View style={styles.qrPlaceholder}>
            <Text style={styles.qrIcon}>📱</Text>
            <Text style={styles.qrLabel}>QR Code</Text>
            <Text style={styles.qrId} numberOfLines={1}>{item.qrCode}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.shareBtn} onPress={() => shareQR(item)}>
          <Text style={styles.shareBtnText}>Compartir QR</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Códigos QR</Text>
        <Text style={styles.headerCount}>{classrooms.length} espacios</Text>
      </View>

      <FlatList
        data={classrooms}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📱</Text>
            <Text style={styles.emptyText}>Sin espacios disponibles</Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  headerBar: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  headerCount: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardInfo: { flex: 1, marginRight: 10 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  cardMeta: { fontSize: 13, color: colors.muted, marginTop: 4 },
  typeBadge: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeText: { fontSize: 11, fontWeight: '600', color: colors.foreground },
  qrSection: {
    alignItems: 'center',
    marginBottom: 12,
  },
  qrPlaceholder: {
    width: 120,
    height: 120,
    backgroundColor: colors.secondary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  qrIcon: { fontSize: 32 },
  qrLabel: { fontSize: 11, fontWeight: '600', color: colors.muted, marginTop: 4 },
  qrId: { fontSize: 9, color: colors.muted, marginTop: 2, maxWidth: 100 },
  shareBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  shareBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 16, fontWeight: '600', color: colors.muted },
})
