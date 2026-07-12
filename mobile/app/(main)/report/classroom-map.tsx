import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'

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
      .then((data) => {
        setMapData(data)
      })
      .catch(() => {})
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

  function handleAssetPress(asset: Asset) {
    router.push({
      pathname: '/(main)/report/report-form',
      params: { assetId: asset.id, classroomId, assetName: asset.label },
    })
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando mapa...</Text>
      </View>
    )
  }

  if (!mapData) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>No se pudo cargar el mapa</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{mapData.classroom.name}</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.success }]} /><Text style={styles.legendText}>OK</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.danger }]} /><Text style={styles.legendText}>Dañado</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.warning }]} /><Text style={styles.legendText}>Manten.</Text></View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.mapContainer} horizontal>
        <View style={[styles.map, { width: Math.max((mapData.gridWidth || 8) * 72, 350), height: Math.max((mapData.gridHeight || 6) * 72, 400) }]}>
          {mapData.assets.map((asset) => (
            <TouchableOpacity
              key={asset.id}
              style={[
                styles.asset,
                {
                  left: asset.posX * 60,
                  top: asset.posY * 60,
                  backgroundColor: getStatusColor(asset.status),
                },
              ]}
              onPress={() => handleAssetPress(asset)}
            >
              <Text style={styles.assetLabel}>{asset.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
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
  loadingText: {
    marginTop: 12,
    color: colors.muted,
    fontSize: 15,
  },
  errorText: {
    fontSize: 16,
    color: colors.muted,
    marginBottom: 16,
  },
  header: {
    backgroundColor: colors.card,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backLink: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.foreground,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: colors.muted,
  },
  mapContainer: {
    padding: 20,
  },
  map: {
    position: 'relative',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  asset: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  assetLabel: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  backBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
})
