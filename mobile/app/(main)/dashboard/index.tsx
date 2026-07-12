import { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors, statusColor } from '../../../lib/colors'
import { Role, canViewAnalytics } from '../../../lib/roles'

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
      if (stored) {
        const user = JSON.parse(stored)
        setRole(user.role || 'STUDENT')
      }

      const isManager = role === 'ADMIN' || role === 'TECHNICIAN'

      const [kpisData, ticketsData] = await Promise.all([
        isManager ? api.getKpis().catch(() => null) : api.getMyStats().catch(() => null),
        isManager ? api.getTickets().catch(() => []) : api.getMyTickets().catch(() => []),
      ])

      if (kpisData) {
        if (isManager) {
          setKpis(kpisData)
        } else {
          setKpis({
            activeTickets: kpisData.ticketsReported || 0,
            resolvedToday: 0,
            avgResolutionTime: `${kpisData.points || 0} pts`,
            urgentPending: 0,
            totalAssets: 0,
            totalUsers: 0,
          })
        }
      }
      setTickets(Array.isArray(ticketsData) ? ticketsData.slice(0, 5) : [])
    } catch {} finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [role])

  useEffect(() => { fetchData() }, [fetchData])

  function onRefresh() {
    setRefreshing(true)
    fetchData()
  }

  function formatDate(dateStr: string) {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
    } catch { return dateStr }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const isManager = role === 'ADMIN' || role === 'TECHNICIAN'

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>UniFix TI</Text>
        <Text style={styles.headerSub}>FIC - UTMACH</Text>
      </View>

      <View style={styles.heroSection}>
        <Text style={styles.heroLabel}>{isManager ? 'Centro de control' : 'Mi seguimiento'}</Text>
        <Text style={styles.heroTitle}>
          {isManager ? 'Estado de la infraestructura' : 'Tus reportes y su avance'}
        </Text>
        <Text style={styles.heroDesc}>
          {isManager
            ? 'Qué falla, dónde falla y qué tan rápido se resuelve.'
            : 'Qué reportaste, cómo va cada caso y qué activos te generan más incidencias.'}
        </Text>
      </View>

      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { borderLeftColor: '#f59e0b' }]}>
          <Text style={styles.kpiLabel}>{isManager ? 'Activos' : 'Mis Reportes'}</Text>
          <Text style={styles.kpiValue}>{kpis?.activeTickets ?? 0}</Text>
          <Text style={styles.kpiHint}>{isManager ? 'Abiertos + en progreso' : 'Enviados'}</Text>
        </View>
        {isManager && (
          <>
            <View style={[styles.kpiCard, { borderLeftColor: '#10b981' }]}>
              <Text style={styles.kpiLabel}>Resueltos</Text>
              <Text style={styles.kpiValue}>{kpis?.resolvedToday ?? 0}</Text>
              <Text style={styles.kpiHint}>Cerrados o resueltos</Text>
            </View>
            <View style={[styles.kpiCard, { borderLeftColor: '#3b82f6' }]}>
              <Text style={styles.kpiLabel}>Cierre</Text>
              <Text style={styles.kpiValue}>{kpis?.avgResolutionTime ?? '0%'}</Text>
              <Text style={styles.kpiHint}>Ratio de resolución</Text>
            </View>
            <View style={[styles.kpiCard, { borderLeftColor: '#ef4444' }]}>
              <Text style={styles.kpiLabel}>Críticos</Text>
              <Text style={styles.kpiValue}>{kpis?.urgentPending ?? 0}</Text>
              <Text style={styles.kpiHint}>Alta urgencia</Text>
            </View>
          </>
        )}
        {!isManager && (
          <>
            <View style={[styles.kpiCard, { borderLeftColor: '#10b981' }]}>
              <Text style={styles.kpiLabel}>Puntos</Text>
              <Text style={styles.kpiValue}>{kpis?.avgResolutionTime ?? '0'}</Text>
              <Text style={styles.kpiHint}>Acumulados</Text>
            </View>
            <View style={[styles.kpiCard, { borderLeftColor: '#8b5cf6' }]}>
              <Text style={styles.kpiLabel}>Nivel</Text>
              <Text style={styles.kpiValue}>{kpis?.urgentPending ?? 1}</Text>
              <Text style={styles.kpiHint}>Actual</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{isManager ? 'Tráfico reciente' : 'Mis tickets recientes'}</Text>
        {tickets.length === 0 ? (
          <View style={styles.emptySmall}>
            <Text style={styles.emptyText}>Sin tickets recientes</Text>
          </View>
        ) : (
          tickets.map((ticket) => (
            <View key={ticket.id} style={styles.ticketRow}>
              <View style={styles.ticketInfo}>
                <Text style={styles.ticketTitle} numberOfLines={1}>{ticket.title}</Text>
                <Text style={styles.ticketMeta}>{ticket.classroom?.name || '—'}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusColor(ticket.status) }]}>
                <Text style={styles.statusText}>{ticket.status.replace('_', ' ')}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      {isManager && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumen</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Inventario</Text>
              <Text style={styles.infoValue}>{kpis?.totalAssets ?? 0}</Text>
              <Text style={styles.infoHint}>activos trazados</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Usuarios</Text>
              <Text style={styles.infoValue}>{kpis?.totalUsers ?? 0}</Text>
              <Text style={styles.infoHint}>operando en la plataforma</Text>
            </View>
          </View>
        </View>
      )}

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
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2 },
  heroSection: {
    backgroundColor: colors.card,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroLabel: { fontSize: 11, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 1 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: colors.foreground, marginTop: 8 },
  heroDesc: { fontSize: 14, color: colors.muted, marginTop: 6, lineHeight: 20 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  kpiValue: { fontSize: 24, fontWeight: '800', color: colors.foreground, marginTop: 6 },
  kpiHint: { fontSize: 11, color: colors.muted, marginTop: 2 },
  section: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 12,
  },
  ticketRow: {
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
  ticketInfo: { flex: 1, marginRight: 10 },
  ticketTitle: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  ticketMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  emptySmall: {
    backgroundColor: colors.card,
    borderRadius: 10,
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
  infoCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoLabel: { fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 28, fontWeight: '800', color: colors.foreground, marginTop: 4 },
  infoHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
})
