import { useState, useEffect } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { EmptyState, LoadingState, Screen, ScreenHeader } from '../../../components/ui'

interface Asset {
  id: string
  label: string
  type: string
  status: string
  posX: number
  posY: number
}

interface ClassroomMap {
  classroom: { id: string; name: string; gridWidth: number; gridHeight: number }
  gridWidth: number
  gridHeight: number
  assets: Asset[]
}

export default function ClassroomMapScreen() {
  const { classroomId } = useLocalSearchParams<{ classroomId: string }>()
  const router = useRouter()
  const [mapData, setMapData] = useState<ClassroomMap | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!classroomId) return
    api.getClassroomMap(classroomId)
      .then((data) => setMapData(data))
      .finally(() => setLoading(false))
  }, [classroomId])

  function getStatusColor(status: string): string {
    const map: Record<string, string> = {
      OK: colors.success,
      DAMAGED: colors.danger,
      MAINTENANCE: colors.warning,
    }
    return map[status] || colors.muted
  }

  if (loading) return <LoadingState label="Cargando mapa del aula..." />

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Seleccion de activo"
        title={mapData?.classroom.name || 'Mapa del aula'}
        subtitle="Toca el activo exacto para abrir el formulario de incidencia."
        right={<TouchableOpacity onPress={() => router.back()}><Text style={styles.backLink}>Volver</Text></TouchableOpacity>}
      />

      {!mapData ? (
        <View style={styles.bodyPad}>
          <EmptyState icon={<Ionicons name="business-outline" size={28} color={colors.muted} />} title="No se pudo cargar el aula" description="Vuelve al paso anterior e intentalo de nuevo." />
        </View>
      ) : (
        <>
          <View style={styles.legendWrap}>
            <Legend color={colors.success} label="OK" />
            <Legend color={colors.danger} label="Danado" />
            <Legend color={colors.warning} label="Mantenimiento" />
          </View>
          <ScrollView contentContainerStyle={styles.bodyPad} horizontal>
            <View style={[styles.map, { width: Math.max((mapData.gridWidth || 8) * 72, 350), height: Math.max((mapData.gridHeight || 6) * 72, 400) }]}>
              {mapData.assets.map((asset) => (
                <TouchableOpacity
                  key={asset.id}
                  style={[
                    styles.asset,
                    { left: asset.posX * 60, top: asset.posY * 60, backgroundColor: getStatusColor(asset.status) },
                  ]}
                  onPress={() => router.push({ pathname: '/(main)/report/report-form', params: { assetId: asset.id, classroomId, assetName: asset.label } })}
                >
                  <Text style={styles.assetLabel}>{asset.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </>
      )}
    </Screen>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  bodyPad: { padding: 16 },
  backLink: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  legendWrap: { flexDirection: 'row', gap: 16, paddingHorizontal: 16, paddingTop: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.muted, fontSize: 12 },
  map: {
    position: 'relative',
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  asset: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  assetLabel: { color: '#fff', fontSize: 9, fontWeight: '700', textAlign: 'center' },
})
