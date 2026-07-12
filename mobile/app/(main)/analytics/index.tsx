import { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { Role, canViewAnalytics } from '../../../lib/roles'

interface Trend {
  name: string
  tickets: number
  resolved: number
}

interface TopAsset {
  id: string
  label: string
  classroom: string
  ticketCount: number
}

export default function AnalyticsScreen() {
  const router = useRouter()
  const [trends, setTrends] = useState<Trend[]>([])
  const [topAssets, setTopAssets] = useState<TopAsset[]>([])
  const [kpis, setKpis] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [role, setRole] = useState<Role>('STUDENT')

  useEffect(() => {
    async function checkAccess() {
      const stored = await AsyncStorage.getItem('user')
      if (stored) {
        const user = JSON.parse(stored)
        setRole(user.role || 'STUDENT')
        if (!canViewAnalytics(user.role)) {
          router.replace('/(main)/dashboard')
          return
        }
      }
    }
    checkAccess()
  }, [])

  const fetchData = useCallback(async () => {
    try {
      const [trendsData, topAssetsData, kpisData] = await Promise.all([
        api.getTrends().catch(() => []),
        api.getTopAssets().catch(() => []),
        api.getKpis().catch(() => null),
      ])
      setTrends(Array.isArray(trendsData) ? trendsData : [])
      setTopAssets(Array.isArray(topAssetsData) ? topAssetsData : [])
      setKpis(kpisData)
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

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const maxTickets = Math.max(...trends.map(t => t.tickets), 1)

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Radar</Text>
        <Text style={styles.headerSub}>Análisis de incidentes</Text>
      </View>

      <View style={styles.heroSection}>
        <Text style={styles.heroLabel}>Analytics</Text>
        <Text style={styles.heroTitle}>De datos operativos a decisiones defendibles</Text>
        <Text style={styles.heroDesc}>Tendencias, activos críticos y métricas para el jurado.</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tendencia (últimos 30 días)</Text>
        <View style={styles.chartContainer}>
          {trends.length === 0 ? (
            <Text style={styles.noData}>Sin datos de tendencia</Text>
          ) : (
            trends.slice(-10).map((trend, i) => (
              <View key={i} style={styles.barRow}>
                <Text style={styles.barLabel}>{trend.name}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${(trend.tickets / maxTickets) * 100}%` }]} />
                </View>
                <Text style={styles.barValue}>{trend.tickets}</Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activos críticos</Text>
        {topAssets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Sin datos de activos</Text>
          </View>
        ) : (
          topAssets.slice(0, 5).map((asset) => (
            <View key={asset.id} style={styles.assetRow}>
              <View style={styles.assetInfo}>
                <Text style={styles.assetLabel} numberOfLines={1}>{asset.label}</Text>
                <Text style={styles.assetClassroom} numberOfLines={1}>{asset.classroom}</Text>
              </View>
              <View style={styles.assetCount}>
                <Text style={styles.assetCountText}>{asset.ticketCount}</Text>
                <Text style={styles.assetCountLabel}>tickets</Text>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Resumen</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{kpis?.activeTickets ?? 0}</Text>
            <Text style={styles.summaryLabel}>Activos</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{kpis?.resolvedToday ?? 0}</Text>
            <Text style={styles.summaryLabel}>Resueltos</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{kpis?.totalAssets ?? 0}</Text>
            <Text style={styles.summaryLabel}>Inventario</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{kpis?.totalUsers ?? 0}</Text>
            <Text style={styles.summaryLabel}>Usuarios</Text>
          </View>
        </View>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  headerBar: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2 },
  heroSection: {
    backgroundColor: colors.card,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroLabel: { fontSize: 11, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 1 },
  heroTitle: { fontSize: 18, fontWeight: '800', color: colors.foreground, marginTop: 8 },
  heroDesc: { fontSize: 14, color: colors.muted, marginTop: 6, lineHeight: 20 },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground, marginBottom: 12 },
  chartContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  barLabel: { width: 50, fontSize: 11, color: colors.muted },
  barTrack: {
    flex: 1,
    height: 20,
    backgroundColor: colors.secondary,
    borderRadius: 6,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 6,
  },
  barValue: { width: 30, fontSize: 12, fontWeight: '700', color: colors.foreground, textAlign: 'right' },
  noData: { fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: 20 },
  assetRow: {
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  assetInfo: { flex: 1, marginRight: 10 },
  assetLabel: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  assetClassroom: { fontSize: 12, color: colors.muted, marginTop: 2 },
  assetCount: { alignItems: 'center' },
  assetCountText: { fontSize: 20, fontWeight: '800', color: colors.danger },
  assetCountLabel: { fontSize: 10, color: colors.muted },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: { fontSize: 14, color: colors.muted },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  summaryValue: { fontSize: 28, fontWeight: '800', color: colors.foreground },
  summaryLabel: { fontSize: 12, color: colors.muted, marginTop: 4 },
})
