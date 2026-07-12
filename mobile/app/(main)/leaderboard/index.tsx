import { useState, useEffect } from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'

interface Player {
  id: string
  name: string
  email: string
  points: number
  level: number
  role: string
  badges: { id: string; name: string; icon: string }[]
  resolvedTickets?: number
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
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  function renderItem({ item, index }: { item: Player; index: number }) {
    const isTop3 = index < 3
    return (
      <View style={[styles.card, isTop3 && styles.topCard]}>
        <View style={styles.rankSection}>
          <Text style={styles.rank}>{isTop3 ? MEDALS[index] : `#${index + 1}`}</Text>
        </View>
        <View style={styles.infoSection}>
          <Text style={styles.name}>{item.name || item.email}</Text>
          <View style={styles.statsRow}>
            <Text style={styles.stat}>Nivel {item.level || 1}</Text>
            <Text style={styles.statDot}>•</Text>
            <Text style={styles.stat}>{item.points} pts</Text>
            {item.resolvedTickets !== undefined && (
              <>
                <Text style={styles.statDot}>•</Text>
                <Text style={styles.stat}>{item.resolvedTickets} resueltos</Text>
              </>
            )}
          </View>
          {item.badges && item.badges.length > 0 && (
            <View style={styles.badgesRow}>
              {item.badges.slice(0, 3).map((b) => (
                <Text key={b.id} style={styles.badge}>{b.icon || '🏅'}</Text>
              ))}
              {item.badges.length > 3 && <Text style={styles.moreBadges}>+{item.badges.length - 3}</Text>}
            </View>
          )}
        </View>
        <View style={styles.pointsSection}>
          <Text style={styles.points}>{item.points}</Text>
          <Text style={styles.pointsLabel}>pts</Text>
        </View>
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

  const students = players.filter((p) => p.role !== 'TECHNICIAN' && p.role !== 'ADMIN')
  const technicians = players.filter((p) => p.role === 'TECHNICIAN')

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={students}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      ListHeaderComponent={
        <View>
          <View style={styles.hero}>
            <Text style={styles.heroIcon}>🏆</Text>
            <Text style={styles.heroTitle}>Ranking UniFix</Text>
            {myStats && (
              <Text style={styles.heroSub}>Tus puntos: {myStats.points || 0} · Nivel {myStats.level || 1}</Text>
            )}
          </View>
          {technicians.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🔧 Técnicos</Text>
              {technicians.map((t, i) => (
                <View key={t.id} style={styles.techCard}>
                  <Text style={styles.techRank}>#{i + 1}</Text>
                  <Text style={styles.techName}>{t.name || t.email}</Text>
                  <Text style={styles.techStats}>{t.resolvedTickets || 0} resueltos · {t.points} pts</Text>
                </View>
              ))}
            </View>
          )}
          <Text style={styles.sectionTitle}>🎓 Estudiantes</Text>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>Aún no hay datos de ranking</Text>
      }
    />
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
  list: {
    paddingBottom: 32,
  },
  hero: {
    backgroundColor: colors.primaryDark,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  heroIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  heroSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    padding: 16,
    paddingBottom: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topCard: {
    borderColor: '#f59e0b',
    borderWidth: 1.5,
  },
  rankSection: {
    width: 40,
    alignItems: 'center',
  },
  rank: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.foreground,
  },
  infoSection: {
    flex: 1,
    marginLeft: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  stat: {
    fontSize: 12,
    color: colors.muted,
  },
  statDot: {
    fontSize: 12,
    color: colors.muted,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  badge: {
    fontSize: 16,
  },
  moreBadges: {
    fontSize: 11,
    color: colors.muted,
    marginLeft: 2,
  },
  pointsSection: {
    alignItems: 'center',
    marginLeft: 8,
  },
  points: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  pointsLabel: {
    fontSize: 10,
    color: colors.muted,
  },
  techCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 12,
    borderRadius: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  techRank: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.muted,
    width: 30,
  },
  techName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  techStats: {
    fontSize: 12,
    color: colors.muted,
  },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    fontSize: 15,
    marginTop: 40,
  },
})
