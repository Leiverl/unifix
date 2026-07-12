import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { api } from '../../../lib/api'
import { colors } from '../../../lib/colors'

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
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleSelectClassroom(classroomId: string) {
    router.push({ pathname: '/(main)/report/classroom-map', params: { classroomId } })
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const floors = selectedBuilding?.floors || []

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!selectedBuilding ? (
        <>
          <Text style={styles.heading}>Selecciona un edificio</Text>
          {buildings.map((b) => (
            <TouchableOpacity key={b.id} style={styles.card} onPress={() => setSelectedBuilding(b)}>
              <Text style={styles.cardTitle}>{b.name}</Text>
              <Text style={styles.cardSub}>{b.floors?.length || 0} pisos</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : !selectedFloor ? (
        <>
          <TouchableOpacity onPress={() => setSelectedBuilding(null)}>
            <Text style={styles.breadcrumb}>← {selectedBuilding.name}</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>Selecciona un piso</Text>
          {floors.map((f) => (
            <TouchableOpacity key={f.number} style={styles.card} onPress={() => setSelectedFloor(f.number)}>
              <Text style={styles.cardTitle}>Piso {f.number}</Text>
              <Text style={styles.cardSub}>{f.classrooms?.length || 0} aulas</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : (
        <>
          <TouchableOpacity onPress={() => setSelectedFloor(null)}>
            <Text style={styles.breadcrumb}>← Piso {selectedFloor}</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>Selecciona un aula</Text>
          {floors
            .find((f) => f.number === selectedFloor)
            ?.classrooms.map((c) => (
              <TouchableOpacity key={c.id} style={styles.card} onPress={() => handleSelectClassroom(c.id)}>
                <Text style={styles.cardTitle}>{c.name}</Text>
              </TouchableOpacity>
            ))}
        </>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 20,
    marginTop: 12,
  },
  breadcrumb: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 8,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.foreground,
  },
  cardSub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
  },
})
