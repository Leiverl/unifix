import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Image } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { api } from '../../../lib/api'
import { colors, priorityColor } from '../../../lib/colors'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const

export default function ReportFormScreen() {
  const { assetId, classroomId, assetName } = useLocalSearchParams<{ assetId: string; classroomId: string; assetName: string }>()
  const router = useRouter()

  const [title, setTitle] = useState('')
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
    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0].uri)
    }
  }

  async function handleVoiceInput() {
    setRecording(true)
    try {
      const Speech = require('expo-speech')
      Alert.alert('Grabación de voz', 'Di tu reporte en voz alta...')
      setTimeout(() => {
        setRecording(false)
        Alert.alert('Voz', 'Funcionalidad de reconocimiento de voz próximamente.')
      }, 3000)
    } catch {
      setRecording(false)
    }
  }

  async function handleSubmit() {
    if (!title || !description) {
      Alert.alert('Error', 'Completa el título y la descripción')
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
      Alert.alert('Éxito', 'Reporte enviado correctamente', [
        { text: 'Ver mis tickets', onPress: () => router.push('/(main)/my-tickets') },
      ])
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo enviar el reporte')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.assetInfo}>
        <Text style={styles.reportingLabel}>Reportando:</Text>
        <Text style={styles.assetName}>{assetName || 'Activo'}</Text>
      </View>

      <Text style={styles.label}>Título</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. PC no enciende"
        placeholderTextColor={colors.muted}
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Descripción</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe el problema en detalle..."
        placeholderTextColor={colors.muted}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      <View style={styles.voiceRow}>
        <TouchableOpacity style={[styles.voiceBtn, recording && styles.voiceBtnActive]} onPress={handleVoiceInput}>
          <Text style={styles.voiceBtnText}>{recording ? '🔴 Grabando...' : '🎤 Entrada de voz'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Prioridad</Text>
      <View style={styles.priorityRow}>
        {PRIORITIES.map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.chip, priority === p && { backgroundColor: priorityColor(p), borderColor: priorityColor(p) }]}
            onPress={() => setPriority(p)}
          >
            <Text style={[styles.chipText, priority === p && { color: '#fff' }]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Foto</Text>
      <TouchableOpacity style={styles.photoBtn} onPress={handlePickPhoto}>
        <Text style={styles.photoBtnText}>{photo ? '📷 Cambiar foto' : '📷 Adjuntar foto'}</Text>
      </TouchableOpacity>
      {photo && (
        <Image source={{ uri: photo }} style={styles.preview} />
      )}

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Enviar reporte</Text>
        )}
      </TouchableOpacity>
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
    paddingBottom: 40,
  },
  assetInfo: {
    backgroundColor: colors.primaryDark,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  reportingLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },
  assetName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.foreground,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  voiceRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  voiceBtn: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  voiceBtnActive: {
    borderColor: colors.danger,
    backgroundColor: '#fef2f2',
  },
  voiceBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.foreground,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
  photoBtn: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  photoBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    marginTop: 12,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
})
