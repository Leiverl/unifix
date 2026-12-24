import { useState, useEffect } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { FlatList, StyleSheet, Text, View } from 'react-native'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { EmptyState, LoadingState, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'

interface Player {
  id: string
  name: string
  email: string
  points: number
  level: number
  role: string
  badges: { id: string; name: string; icon: string }[]
  ticketsResolved?: number
}

const MEDALS = ['🥇', '🥈', '🥉']

export default function LeaderboardScreen() {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [myStats, setMyStats] = useState<any>(null)

  useEffect(() => {
    async function load() {
      try {
        const [leaderData, stats] = await Promise.all([
          api.getLeaderboard(),
          api.getMyStats().catch(() => null),
        ])
        setPlayers(Array.isArray(leaderData) ? leaderData : leaderData.players || [])
        setMyStats(stats)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <LoadingState label="Calculando ranking..." />

  const students = players.filter((p) => p.role !== 'TECHNICIAN' && p.role !== 'ADMIN')
  const technicians = players.filter((p) => p.role === 'TECHNICIAN')

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Impulso"
        title="Ranking UniFix"
        subtitle={myStats ? `Tus puntos: ${myStats.points || 0} · Nivel ${myStats.level || 1}` : 'Cuando tengas puntos registrados, vas a aparecer en la lista.'}
      />

      <FlatList
        style={styles.container}
        contentContainerStyle={styles.list}
        data={students}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const isTop3 = index < 3
          return (
            <SurfaceCard style={[styles.card, isTop3 ? styles.topCard : null]}>
              <View style={styles.rankSection}>
                <Text style={styles.rank}>{isTop3 ? MEDALS[index] : `#${index + 1}`}</Text>
              </View>
              <View style={styles.infoSection}>
                <Text style={styles.name}>{item.name || item.email}</Text>
                <Text style={styles.statsText}>Nivel {item.level || 1} · {item.points} pts</Text>
                {item.badges && item.badges.length > 0 ? (
                  <View style={styles.badgesRow}>
                    {item.badges.slice(0, 3).map((b) => <Text key={b.id} style={styles.badge}>{b.icon || '🏅'}</Text>)}
                    {item.badges.length > 3 ? <Text style={styles.moreBadges}>+{item.badges.length - 3}</Text> : null}
                  </View>
                ) : null}
              </View>
              <View style={styles.pointsPill}><Text style={styles.pointsPillText}>{item.points}</Text></View>
            </SurfaceCard>
          )
        }}
        ListHeaderComponent={
          <View>
            {technicians.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tecnicos</Text>
                <View style={styles.sectionGap}>
                  {technicians.map((t, i) => (
                    <SurfaceCard key={t.id} style={styles.techCard}>
                      <Text style={styles.techRank}>#{i + 1}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.techName}>{t.name || t.email}</Text>
                        <Text style={styles.techStats}>{t.ticketsResolved || 0} resueltos · {t.points} pts</Text>
                      </View>
                    </SurfaceCard>
                  ))}
                </View>
              </View>
            ) : null}
            <Text style={styles.sectionTitle}>Estudiantes</Text>
          </View>
        }
        ListEmptyComponent={<EmptyState icon={<Ionicons name="trophy-outline" size={28} color={colors.muted} />} title="Aun no hay datos de ranking" description="Cuando existan puntos e insignias veras el tablero aqui." />}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 32 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground, marginBottom: 12 },
  sectionGap: { gap: 10 },
  techCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  techRank: { width: 34, fontSize: 18, fontWeight: '800', color: colors.primary },
  techName: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  techStats: { fontSize: 12, color: colors.muted, marginTop: 4 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  topCard: { borderColor: '#f5c76a' },
  rankSection: { width: 42, alignItems: 'center' },
  rank: { fontSize: 20, fontWeight: '800', color: colors.foreground },
  infoSection: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  statsText: { fontSize: 12, color: colors.muted, marginTop: 4 },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  badge: { fontSize: 16 },
  moreBadges: { fontSize: 11, color: colors.muted, fontWeight: '700' },
  pointsPill: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.primaryLight },
  pointsPillText: { fontSize: 12, fontWeight: '800', color: colors.primaryDark },
})
