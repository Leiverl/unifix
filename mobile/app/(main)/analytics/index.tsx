import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { canViewAnalytics } from '../../../lib/roles'
import { EmptyState, LoadingState, MetricCard, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'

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

  useEffect(() => {
    async function checkAccess() {
      const stored = await AsyncStorage.getItem('user')
      const user = stored ? JSON.parse(stored) : null
      if (user && !canViewAnalytics(user.role)) router.replace('/(main)/dashboard')
    }
    checkAccess()
  }, [router])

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
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) return <LoadingState label="Preparando radar operativo..." />

  const maxTickets = Math.max(...trends.map((t) => t.tickets), 1)

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Radar"
        title="Analitica operativa"
        subtitle="Tendencias, activos criticos y señales listas para presentar o decidir."
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData() }} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <View style={styles.metricsRow}>
          <MetricCard label="Activos" value={kpis?.activeTickets ?? 0} hint="Tickets abiertos y en progreso" accent={colors.warning} />
          <MetricCard label="Resueltos" value={kpis?.resolvedToday ?? 0} hint="Casos cerrados hoy" accent={colors.success} />
        </View>
        <View style={styles.metricsRow}>
          <MetricCard label="Inventario" value={kpis?.totalAssets ?? 0} hint="Activos trazados" accent={colors.primary} />
          <MetricCard label="Usuarios" value={kpis?.totalUsers ?? 0} hint="Operando en plataforma" accent={colors.danger} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tendencia reciente</Text>
          <SurfaceCard>
            {trends.length === 0 ? (
              <EmptyState icon={<Ionicons name="analytics-outline" size={28} color={colors.muted} />} title="Sin datos de tendencia" description="Cuando se acumulen incidencias veras el comportamiento por fecha." />
            ) : (
              <View style={styles.chartWrap}>
                {trends.slice(-10).map((trend) => (
                  <View key={trend.name} style={styles.barRow}>
                    <Text style={styles.barLabel}>{trend.name}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${(trend.tickets / maxTickets) * 100}%` }]} />
                    </View>
                    <Text style={styles.barValue}>{trend.tickets}</Text>
                  </View>
                ))}
              </View>
            )}
          </SurfaceCard>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activos criticos</Text>
          <SurfaceCard>
            {topAssets.length === 0 ? (
              <EmptyState icon={<Ionicons name="hardware-chip-outline" size={28} color={colors.muted} />} title="Sin activos criticos" description="Todavia no hay suficiente historial para destacar equipos conflictivos." />
            ) : (
              <View style={styles.assetList}>
                {topAssets.slice(0, 5).map((asset, index) => (
                  <View key={asset.id} style={[styles.assetRow, index < Math.min(topAssets.length, 5) - 1 ? styles.divider : null]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.assetLabel} numberOfLines={1}>{asset.label}</Text>
                      <Text style={styles.assetClassroom} numberOfLines={1}>{asset.classroom}</Text>
                    </View>
                    <View style={styles.assetCountBadge}>
                      <Text style={styles.assetCountValue}>{asset.ticketCount}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </SurfaceCard>
        </View>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  metricsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  section: { marginTop: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground, marginBottom: 12 },
  chartWrap: { gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center' },
  barLabel: { width: 54, fontSize: 11, color: colors.muted },
  barTrack: { flex: 1, height: 22, backgroundColor: colors.secondary, borderRadius: 999, overflow: 'hidden', marginHorizontal: 8 },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 },
  barValue: { width: 30, fontSize: 12, fontWeight: '700', color: colors.foreground, textAlign: 'right' },
  assetList: { gap: 0 },
  assetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  assetLabel: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  assetClassroom: { fontSize: 12, color: colors.muted, marginTop: 4 },
  assetCountBadge: { minWidth: 40, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.primaryLight, alignItems: 'center' },
  assetCountValue: { color: colors.primaryDark, fontSize: 13, fontWeight: '800' },
})
