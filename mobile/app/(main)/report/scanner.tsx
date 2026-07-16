import { useState } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRouter } from 'expo-router'
import { colors } from '../../../lib/colors'
import { LoadingState } from '../../../components/ui'

export default function ScannerScreen() {
  const router = useRouter()
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)

  if (!permission) return <LoadingState label="Solicitando acceso a la camara..." />

  if (!permission.granted) {
    return (
      <View style={styles.permissionShell}>
        <Ionicons name="camera-outline" size={42} color={colors.primaryDark} style={styles.permissionIcon} />
        <Text style={styles.permissionTitle}>Necesitamos acceso a la camara</Text>
        <Text style={styles.permissionText}>Escanea el QR del aula para llevarte directo al activo correcto.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Conceder permiso</Text>
        </TouchableOpacity>
      </View>
    )
  }

  function handleBarCodeScanned({ data }: { data: string }) {
    if (scanned) return
    setScanned(true)
    try {
      const parsed = JSON.parse(data)
      if (parsed.classroomId) {
        router.push({ pathname: '/(main)/report/classroom-map', params: { classroomId: parsed.classroomId } })
        return
      }
    } catch {}
    if (data.startsWith('classroom:')) {
      const id = data.replace('classroom:', '')
      router.push({ pathname: '/(main)/report/classroom-map', params: { classroomId: id } })
      return
    }
    setScanned(false)
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing="back" onBarcodeScanned={scanned ? undefined : handleBarCodeScanned} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}>
        <View style={styles.overlay}>
          <View style={styles.headerCard}>
            <Text style={styles.title}>Escanea el codigo QR</Text>
            <Text style={styles.subtitle}>Apunta al aula para ir directo al mapa y elegir el activo.</Text>
          </View>
          <View style={styles.frameContainer}>
            <View style={styles.frame} />
          </View>
          <Text style={styles.instruction}>Mantén el QR dentro del marco</Text>
        </View>
      </CameraView>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.manualButton} onPress={() => router.push('/(main)/report/select-building')}>
          <Text style={styles.manualButtonText}>Seleccion manual</Text>
        </TouchableOpacity>
        {scanned ? (
          <TouchableOpacity style={styles.rescanButton} onPress={() => setScanned(false)}>
            <Text style={styles.rescanButtonText}>Volver a escanear</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  headerCard: { backgroundColor: 'rgba(17, 24, 39, 0.52)', borderRadius: 20, padding: 18, width: '100%' },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: 'rgba(255,255,255,0.78)', fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  frameContainer: { alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250, borderWidth: 3, borderColor: colors.primary, borderRadius: 24 },
  instruction: { color: 'rgba(255,255,255,0.88)', fontSize: 15, textAlign: 'center', paddingHorizontal: 40 },
  bottom: { paddingVertical: 24, paddingHorizontal: 20, gap: 12 },
  manualButton: { backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  manualButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  rescanButton: { backgroundColor: 'rgba(255,255,255,0.16)', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  rescanButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  permissionShell: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  permissionIcon: { fontSize: 44, marginBottom: 16 },
  permissionTitle: { fontSize: 22, fontWeight: '800', color: colors.foreground, textAlign: 'center' },
  permissionText: { marginTop: 8, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center', marginBottom: 22 },
  button: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
})
