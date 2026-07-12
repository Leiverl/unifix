import { Stack } from 'expo-router'
import { colors } from '../../../lib/colors'

export default function ReportLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primaryDark },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="scanner" options={{ title: 'Escanear QR' }} />
      <Stack.Screen name="select-building" options={{ title: 'Seleccionar Aula' }} />
      <Stack.Screen name="classroom-map" options={{ title: 'Mapa del Aula' }} />
      <Stack.Screen name="report-form" options={{ title: 'Nuevo Reporte' }} />
    </Stack>
  )
}
