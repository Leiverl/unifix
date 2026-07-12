import { useState, useEffect, useCallback } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Modal, ActivityIndicator, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../../../lib/api'
import { colors, statusColor, priorityColor } from '../../../lib/colors'
import { Role, canManageTickets } from '../../../lib/roles'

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
  const [userId, setUserId] = useState<string>('')

  const isManager = canManageTickets(role)

  const fetchTickets = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('user')
      if (stored) {
        const user = JSON.parse(stored)
        setRole(user.role || 'STUDENT')
        setUserId(user.id || '')
      }

      const data = isManager ? await api.getTickets() : await api.getMyTickets()
      setTickets(Array.isArray(data) ? data : [])
    } catch {} finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [isManager])

  useEffect(() => { fetchTickets() }, [fetchTickets])

  function onRefresh() {
    setRefreshing(true)
    fetchTickets()
  }

  function formatDate(dateStr: string) {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch { return dateStr }
  }

  async function moveTicket(ticket: Ticket, status: string) {
    if (!isManager) return

    const payload: Record<string, unknown> = { status }
    if (status === 'IN_PROGRESS' && !ticket.assignedTo) {
      payload.assignedToId = userId
    }

    try {
      const updated = await api.updateTicket(ticket.id, payload) as Ticket
      setTickets((current) => current.map((item) => item.id === ticket.id ? updated : item))
      setSelectedTicket(updated)
    } catch (e) {
      Alert.alert('Error', 'No se pudo actualizar el ticket')
    }
  }

  function renderTicket({ item }: { item: Ticket }) {
    return (
      <TouchableOpacity style={styles.card} onPress={() => setSelectedTicket(item)}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          <View style={[styles.badge, { backgroundColor: statusColor(item.status) }]}>
            <Text style={styles.badgeText}>{item.status.replace('_', ' ')}</Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.metaText}>📍 {item.classroom?.name || '—'}</Text>
          <Text style={styles.metaText}>🔧 {item.asset?.label || '—'}</Text>
        </View>
        {isManager && item.assignedTo && (
          <Text style={styles.assignedText}>👤 {item.assignedTo.name}</Text>
        )}
        <View style={styles.cardFooter}>
          <View style={[styles.priorityBadge, { backgroundColor: priorityColor(item.priority) }]}>
            <Text style={styles.priorityText}>{item.priority}</Text>
          </View>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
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
        <Text style={styles.headerTitle}>{isManager ? 'Todos los Tickets' : 'Mis Tickets'}</Text>
        <Text style={styles.headerCount}>{tickets.length} tickets</Text>
      </View>

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        renderItem={renderTicket}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>No hay tickets</Text>
            <Text style={styles.emptySub}>{isManager ? 'Ningún ticket registrado' : 'Reporta un incidente para verlo aquí'}</Text>
          </View>
        }
      />

      <Modal visible={!!selectedTicket} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedTicket && (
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
                <Text style={styles.modalLabel}>Descripción</Text>
                <Text style={styles.modalDesc}>{selectedTicket.description || 'Sin descripción'}</Text>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Prioridad</Text>
                  <View style={[styles.priorityBadge, { backgroundColor: priorityColor(selectedTicket.priority) }]}>
                    <Text style={styles.priorityText}>{selectedTicket.priority}</Text>
                  </View>
                </View>
                <Text style={styles.modalLabel}>Aula: {selectedTicket.classroom?.name || '—'}</Text>
                <Text style={styles.modalLabel}>Activo: {selectedTicket.asset?.label || '—'}</Text>
                {isManager && selectedTicket.assignedTo && (
                  <Text style={styles.modalLabel}>Responsable: {selectedTicket.assignedTo.name}</Text>
                )}
                <Text style={styles.modalDate}>{formatDate(selectedTicket.createdAt)}</Text>

                {isManager && (
                  <View style={styles.actions}>
                    {selectedTicket.status === 'OPEN' && (
                      <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={() => moveTicket(selectedTicket, 'IN_PROGRESS')}>
                        <Text style={styles.actionBtnText}>Tomar incidencia</Text>
                      </TouchableOpacity>
                    )}
                    {selectedTicket.status === 'IN_PROGRESS' && (
                      <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={() => moveTicket(selectedTicket, 'RESOLVED')}>
                        <Text style={styles.actionBtnText}>Marcar resuelto</Text>
                      </TouchableOpacity>
                    )}
                    {selectedTicket.status === 'RESOLVED' && (
                      <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.muted }]} onPress={() => moveTicket(selectedTicket, 'CLOSED')}>
                        <Text style={styles.actionBtnText}>Cerrar incidente</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  headerBar: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  headerCount: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  list: {
    padding: 16,
    paddingBottom: 32,
  },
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
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  cardMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 13,
    color: colors.muted,
  },
  assignedText: {
    fontSize: 12,
    color: colors.primary,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  priorityText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 12,
    color: colors.muted,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
  },
  emptySub: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.foreground,
    flex: 1,
  },
  closeBtn: {
    fontSize: 22,
    color: colors.muted,
    paddingLeft: 16,
  },
  modalStatus: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 16,
  },
  modalStatusText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
    textTransform: 'uppercase',
  },
  modalLabel: {
    fontSize: 14,
    color: colors.muted,
    marginBottom: 4,
    marginTop: 12,
  },
  modalDesc: {
    fontSize: 15,
    color: colors.foreground,
    lineHeight: 22,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  modalDate: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 16,
    textAlign: 'right',
  },
  actions: {
    marginTop: 20,
    gap: 10,
  },
  actionBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
})
