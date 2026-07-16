import { useState, useEffect } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'
import { EmptyState, LoadingState, Screen, ScreenHeader, SurfaceCard } from '../../../components/ui'

interface Building {
  id: string
  name: string
  floors: { number: number; classrooms: { id: string; name: string }[] }[]
}

export default function SelectBuildingScreen() {
  const router = useRouter()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null)
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([api.getBuildings(), api.getClassrooms()])
      .then(([buildingRows, classroomRows]) => {
        const enriched = buildingRows.map((building: any) => ({
          ...building,
          floors: Array.from(new Set(classroomRows.filter((room: any) => room.building?.name === building.name).map((room: any) => room.floor)))
            .sort((a: any, b: any) => a - b)
            .map((floor: any) => ({
              number: floor,
              classrooms: classroomRows
                .filter((room: any) => room.building?.name === building.name && room.floor === floor)
                .map((room: any) => ({ id: room.id, name: room.name })),
            })),
        }))
        setBuildings(enriched)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingState label="Cargando espacios..." />

  const floors = selectedBuilding?.floors || []
  const classrooms = floors.find((f) => f.number === selectedFloor)?.classrooms || []

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Seleccion manual"
        title={!selectedBuilding ? 'Elige un edificio' : selectedFloor === null ? 'Elige un piso' : 'Elige un aula'}
        subtitle={!selectedBuilding ? 'Navega por edificio, piso y aula para ubicar el activo manualmente.' : selectedFloor === null ? selectedBuilding.name : `Piso ${selectedFloor} · ${selectedBuilding.name}`}
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {selectedBuilding ? (
          <TouchableOpacity onPress={() => selectedFloor === null ? setSelectedBuilding(null) : setSelectedFloor(null)}>
            <Text style={styles.breadcrumb}>← {selectedFloor === null ? 'Volver a edificios' : `Volver a pisos de ${selectedBuilding.name}`}</Text>
          </TouchableOpacity>
        ) : null}

        {!selectedBuilding ? (
          buildings.length === 0 ? (
            <EmptyState icon={<Ionicons name="business-outline" size={28} color={colors.muted} />} title="Sin edificios disponibles" description="No se encontraron edificios con aulas configuradas." />
          ) : (
            buildings.map((b) => (
              <TouchableOpacity key={b.id} onPress={() => setSelectedBuilding(b)} style={styles.itemWrap}>
                <SurfaceCard>
                  <Text style={styles.cardTitle}>{b.name}</Text>
                  <Text style={styles.cardSub}>{b.floors?.length || 0} pisos con aulas registradas</Text>
                </SurfaceCard>
              </TouchableOpacity>
            ))
          )
        ) : selectedFloor === null ? (
          floors.length === 0 ? (
            <EmptyState icon={<Ionicons name="layers-outline" size={28} color={colors.muted} />} title="Sin pisos disponibles" description="Este edificio no tiene aulas disponibles para seleccion manual." />
          ) : (
            floors.map((f) => (
              <TouchableOpacity key={f.number} onPress={() => setSelectedFloor(f.number)} style={styles.itemWrap}>
                <SurfaceCard>
                  <Text style={styles.cardTitle}>Piso {f.number}</Text>
                  <Text style={styles.cardSub}>{f.classrooms?.length || 0} aulas detectadas</Text>
                </SurfaceCard>
              </TouchableOpacity>
            ))
          )
        ) : classrooms.length === 0 ? (
          <EmptyState icon={<Ionicons name="school-outline" size={28} color={colors.muted} />} title="Sin aulas en este piso" description="Prueba con otro nivel o vuelve a escanear el QR del aula." />
        ) : (
          classrooms.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => router.push({ pathname: '/(main)/report/classroom-map', params: { classroomId: c.id } })} style={styles.itemWrap}>
              <SurfaceCard>
                <Text style={styles.cardTitle}>{c.name}</Text>
                <Text style={styles.cardSub}>Abrir mapa del aula</Text>
              </SurfaceCard>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  breadcrumb: { fontSize: 14, color: colors.primary, fontWeight: '700', marginBottom: 14 },
  itemWrap: { marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.foreground },
  cardSub: { fontSize: 13, color: colors.muted, marginTop: 6 },
})
