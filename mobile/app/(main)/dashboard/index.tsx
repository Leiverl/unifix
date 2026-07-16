import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { RefreshControl, StyleSheet, Text, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors, statusColor } from '../../../lib/colors'
import { Role } from '../../../lib/roles'
import { EmptyState, LoadingState, MetricCard, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'

interface KPIs {
  activeTickets: number
  resolvedToday: number
  avgResolutionTime: string
  urgentPending: number
  totalAssets: number
  totalUsers: number
}

interface Ticket {
  id: string
  title: string
  status: string
  priority: string
  classroom?: { name: string }
  createdAt: string
}

export default function DashboardScreen() {
  const [kpis, setKpis] = useState<KPIs | null>(null)
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [role, setRole] = useState<Role>('STUDENT')

  const fetchData = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('user')
      const parsedUser = stored ? JSON.parse(stored) : null
      const currentRole = parsedUser?.role || 'STUDENT'
      setRole(currentRole)

      const isManager = currentRole === 'ADMIN' || currentRole === 'TECHNICIAN'
      const [kpisData, ticketsData] = await Promise.all([
        isManager ? api.getKpis().catch(() => null) : api.getMyStats().catch(() => null),
        isManager ? api.getTickets().catch(() => []) : api.getMyTickets().catch(() => []),
      ])

      if (kpisData) {
        if (isManager) {
          setKpis(kpisData)
        } else {
          setKpis({
            activeTickets: kpisData.ticketCount || 0,
            resolvedToday: kpisData.resolvedCount || 0,
            avgResolutionTime: `${kpisData.points || 0} pts`,
            urgentPending: kpisData.rank || 0,
            totalAssets: 0,
            totalUsers: 0,
          })
        }
      }

      setTickets(Array.isArray(ticketsData) ? ticketsData.slice(0, 5) : [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) return <LoadingState label="Cargando panorama operativo..." />

  const isManager = role === 'ADMIN' || role === 'TECHNICIAN'

  return (
    <Screen
      scroll
      contentContainerStyle={styles.content}
    >
      <View>
        <ScreenHeader
          eyebrow={isManager ? 'Centro de control' : 'Mi seguimiento'}
          title={isManager ? 'Estado de la infraestructura' : 'Tus reportes y su avance'}
          subtitle={isManager ? 'Que falla, donde falla y que tan rapido se resuelve.' : 'Revisa tus tickets, su estado y el avance de soporte.'}
        />

        <View style={styles.metricsWrap}>
          <MetricCard label={isManager ? 'Activos' : 'Mis reportes'} value={kpis?.activeTickets ?? 0} hint={isManager ? 'Abiertos y en progreso' : 'Incidencias registradas'} accent={colors.warning} />
          <MetricCard label={isManager ? 'Resueltos' : 'Puntos'} value={isManager ? (kpis?.resolvedToday ?? 0) : (kpis?.avgResolutionTime ?? '0 pts')} hint={isManager ? 'Casos cerrados hoy' : 'Acumulados'} accent={colors.success} />
          <MetricCard label={isManager ? 'Criticos' : 'Ranking'} value={isManager ? (kpis?.urgentPending ?? 0) : `#${kpis?.urgentPending ?? 0}`} hint={isManager ? 'Pendientes de alta urgencia' : 'Posicion actual'} accent={colors.danger} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isManager ? 'Actividad reciente' : 'Mis tickets recientes'}</Text>
          <SurfaceCard>
            {tickets.length === 0 ? (
              <EmptyState icon={<Ionicons name="document-text-outline" size={28} color={colors.muted} />} title="Sin tickets recientes" description="Cuando existan incidencias activas, apareceran aqui." />
            ) : (
              <View style={styles.ticketList}>
                {tickets.map((ticket, index) => (
                  <View key={ticket.id} style={[styles.ticketRow, index < tickets.length - 1 ? styles.ticketDivider : null]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ticketTitle} numberOfLines={1}>{ticket.title}</Text>
                      <Text style={styles.ticketMeta}>{ticket.classroom?.name || 'Sin aula asignada'}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusColor(ticket.status) }]}>
                      <Text style={styles.statusText}>{ticket.status.replace('_', ' ')}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </SurfaceCard>
        </View>

        {isManager ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resumen</Text>
            <View style={styles.summaryRow}>
              <SurfaceCard style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Inventario</Text>
                <Text style={styles.summaryValue}>{kpis?.totalAssets ?? 0}</Text>
                <Text style={styles.summaryHint}>activos trazados</Text>
              </SurfaceCard>
              <SurfaceCard style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Usuarios</Text>
                <Text style={styles.summaryValue}>{kpis?.totalUsers ?? 0}</Text>
                <Text style={styles.summaryHint}>operando en la plataforma</Text>
              </SurfaceCard>
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  metricsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground, marginBottom: 12 },
  ticketList: { gap: 0 },
  ticketRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  ticketDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  ticketTitle: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  ticketMeta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1 },
  summaryLabel: { fontSize: 11, color: colors.muted, textTransform: 'uppercase', fontWeight: '700', letterSpacing: 1 },
  summaryValue: { fontSize: 28, fontWeight: '800', color: colors.foreground, marginTop: 8 },
  summaryHint: { fontSize: 12, color: colors.muted, marginTop: 4 },
})
