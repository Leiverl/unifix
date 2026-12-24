import { useState } from 'react'
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { api } from '../../../lib/api'
import { colors, priorityColor } from '../../../lib/colors'
import { PrimaryButton, Screen, ScreenHeader, SecondaryButton, SurfaceCard } from '../../../components/ui'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

export default function ReportFormScreen() {
  const { assetId, classroomId, assetName } = useLocalSearchParams<{ assetId: string; classroomId: string; assetName: string }>()
  const router = useRouter()
  const [title, setTitle] = useState(assetName ? `Incidencia en ${assetName}` : '')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<string>('MEDIUM')
  const [photo, setPhoto] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)

  async function handlePickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    })
    if (!result.canceled && result.assets[0]) setPhoto(result.assets[0].uri)
  }

  async function handleVoiceInput() {
    setRecording(true)
    try {
      Alert.alert('Entrada de voz', 'El reconocimiento de voz quedó pendiente. Usa el campo de texto por ahora.')
    } finally {
      setRecording(false)
    }
  }

  async function handleSubmit() {
    if (!title || !description) {
      Alert.alert('Error', 'Completa el título y la descripción.')
      return
    }

    setLoading(true)
    try {
      await api.createTicket({
        assetId,
        classroomId,
        title,
        description,
        priority,
        photo: photo ? { uri: photo } : undefined,
      })

      Alert.alert('Reporte enviado', 'La incidencia quedó registrada.', [
        { text: 'Ver mis tickets', onPress: () => router.replace('/(main)/my-tickets') },
      ])
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo enviar el reporte. Revisa tu conexión.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Registrar incidencia"
        title={assetName || 'Activo seleccionado'}
        subtitle="Cuenta qué falla y desde cuándo. El aula y el activo ya están seleccionados."
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <SurfaceCard style={styles.assetInfo}>
          <Text style={styles.reportingLabel}>Reportando sobre</Text>
          <Text style={styles.assetName}>{assetName || 'Activo'}</Text>
        </SurfaceCard>

        <Text style={styles.label}>Titulo</Text>
        <TextInput style={styles.input} placeholder="Ej. PC no enciende" placeholderTextColor={colors.muted} value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Descripcion</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe el problema en detalle..."
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Prioridad</Text>
        <View style={styles.priorityRow}>
          {PRIORITIES.map((p) => (
            <TouchableOpacity key={p} style={[styles.chip, priority === p ? { backgroundColor: priorityColor(p), borderColor: priorityColor(p) } : null]} onPress={() => setPriority(p)}>
              <Text style={[styles.chipText, priority === p ? { color: '#fff' } : null]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actionsRow}>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={recording ? 'Procesando...' : 'Entrada de voz'} onPress={handleVoiceInput} disabled={recording} />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={photo ? 'Cambiar foto' : 'Adjuntar foto'} onPress={handlePickPhoto} />
          </View>
        </View>

        {photo ? <Image source={{ uri: photo }} style={styles.preview} /> : null}

        <TouchableOpacity style={[styles.submitBtn, loading ? styles.submitBtnDisabled : null]} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Enviar reporte</Text>}
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  assetInfo: { backgroundColor: colors.primaryDark },
  reportingLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '600' },
  assetName: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 4 },
  label: { fontSize: 14, fontWeight: '700', color: colors.foreground, marginBottom: 8, marginTop: 18 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.foreground,
  },
  textArea: { minHeight: 120, paddingTop: 14 },
  priorityRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    minWidth: '23%',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.muted },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  preview: { width: '100%', height: 190, borderRadius: 14, marginTop: 14 },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 26,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
})
