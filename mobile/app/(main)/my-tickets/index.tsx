import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Alert, FlatList, Modal, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors, priorityColor, statusColor } from '../../../lib/colors'
import { Role, canManageTickets } from '../../../lib/roles'
import { EmptyState, LoadingState, PrimaryButton, Screen, ScreenHeader, SecondaryButton, SurfaceCard } from '../../../components/ui'

interface Ticket {
  id: string
  title: string
  description: string
  status: string
  priority: string
  classroom?: { name: string }
  asset?: { label: string }
  createdAt: string
  assignedTo?: { id?: string; name: string }
}

export default function MyTicketsScreen() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [role, setRole] = useState<Role>('STUDENT')
  const [userId, setUserId] = useState('')

  const isManager = canManageTickets(role)

  const fetchTickets = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('user')
      const user = stored ? JSON.parse(stored) : null
      setRole(user?.role || 'STUDENT')
      setUserId(user?.id || '')

      const data = isManager ? await api.getTickets() : await api.getMyTickets()
      setTickets(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [isManager])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  function formatDate(dateStr: string) {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch {
      return dateStr
    }
  }

  async function moveTicket(ticket: Ticket, status: string) {
    if (!isManager) return

    const payload: Record<string, unknown> = { status }
    if (status === 'IN_PROGRESS' && !ticket.assignedTo) payload.assignedToId = userId

    try {
      const updated = await api.updateTicket(ticket.id, payload) as Ticket
      setTickets((current) => current.map((item) => item.id === ticket.id ? updated : item))
      setSelectedTicket(updated)
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el ticket')
    }
  }

  if (loading) return <LoadingState label="Cargando tickets..." />

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Incidentes"
        title={isManager ? 'Operacion de tickets' : 'Mis tickets'}
        subtitle={isManager ? 'Consulta, toma y cierra incidencias desde una sola bandeja.' : 'Revisa el estado de tus reportes y abre el detalle cuando lo necesites.'}
        right={<Text style={styles.headerCount}>{tickets.length}</Text>}
      />

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.cardWrap} onPress={() => setSelectedTicket(item)}>
            <SurfaceCard>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.cardMeta}>{item.classroom?.name || 'Sin aula'}  ·  {item.asset?.label || 'Sin activo'}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: statusColor(item.status) }]}>
                  <Text style={styles.badgeText}>{item.status.replace('_', ' ')}</Text>
                </View>
              </View>
              {isManager && item.assignedTo ? <Text style={styles.assignedText}>Responsable: {item.assignedTo.name}</Text> : null}
              <View style={styles.cardFooter}>
                <View style={[styles.priorityBadge, { backgroundColor: priorityColor(item.priority) }]}>
                  <Text style={styles.priorityText}>{item.priority}</Text>
                </View>
                <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
              </View>
            </SurfaceCard>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTickets() }} colors={[colors.primary]} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState icon={<Ionicons name="receipt-outline" size={28} color={colors.muted} />} title="No hay tickets" description={isManager ? 'Ninguna incidencia registrada por ahora.' : 'Cuando envies un reporte aparecera aqui.'} />}
      />

      <Modal visible={!!selectedTicket} transparent animationType="slide" onRequestClose={() => setSelectedTicket(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedTicket ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedTicket.title}</Text>
                  <TouchableOpacity onPress={() => setSelectedTicket(null)}>
                    <Text style={styles.closeBtn}>✕</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.modalStatus, { backgroundColor: statusColor(selectedTicket.status) }]}>
                  <Text style={styles.modalStatusText}>{selectedTicket.status.replace('_', ' ')}</Text>
                </View>
                <Text style={styles.modalSectionLabel}>Descripcion</Text>
                <Text style={styles.modalDesc}>{selectedTicket.description || 'Sin descripcion'}</Text>
                <Text style={styles.metaLine}>Aula: {selectedTicket.classroom?.name || 'Sin aula'}</Text>
                <Text style={styles.metaLine}>Activo: {selectedTicket.asset?.label || 'Sin activo'}</Text>
                {isManager && selectedTicket.assignedTo ? <Text style={styles.metaLine}>Responsable: {selectedTicket.assignedTo.name}</Text> : null}
                <Text style={styles.modalDate}>{formatDate(selectedTicket.createdAt)}</Text>

                {isManager ? (
                  <View style={styles.actions}>
                    {selectedTicket.status === 'OPEN' ? <PrimaryButton label="Tomar incidencia" onPress={() => moveTicket(selectedTicket, 'IN_PROGRESS')} /> : null}
                    {selectedTicket.status === 'IN_PROGRESS' ? <PrimaryButton label="Marcar resuelto" onPress={() => moveTicket(selectedTicket, 'RESOLVED')} /> : null}
                    {selectedTicket.status === 'RESOLVED' ? <SecondaryButton label="Cerrar incidente" onPress={() => moveTicket(selectedTicket, 'CLOSED')} /> : null}
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  headerCount: { fontSize: 22, fontWeight: '800', color: colors.primary },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  cardWrap: { marginBottom: 12 },
  cardHeader: { flexDirection: 'row', gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  cardMeta: { fontSize: 12, color: colors.muted, marginTop: 6, lineHeight: 18 },
  assignedText: { fontSize: 12, color: colors.muted, marginTop: 10 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  priorityBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  priorityText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  dateText: { fontSize: 11, color: colors.muted },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
    maxHeight: '82%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  modalTitle: { flex: 1, fontSize: 22, fontWeight: '800', color: colors.foreground },
  closeBtn: { fontSize: 22, color: colors.muted, fontWeight: '700' },
  modalStatus: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  modalStatusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  modalSectionLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 1 },
  modalDesc: { fontSize: 15, color: colors.foreground, lineHeight: 22 },
  metaLine: { fontSize: 14, color: colors.muted },
  modalDate: { fontSize: 12, color: colors.muted, marginTop: 4 },
  actions: { gap: 10, marginTop: 12 },
})
