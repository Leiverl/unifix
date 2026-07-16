import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { api } from './api'

export const PUSH_TOKEN_STORAGE_KEY = 'push_token'

export async function registerDeviceForPush() {
  if (!Device.isDevice) return null

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#d97706',
    })
  }

  const existingPermissions = await Notifications.getPermissionsAsync()
  let isGranted = (existingPermissions as any).granted === true || (existingPermissions as any).status === 'granted'
  if (!isGranted) {
    const requestedPermissions = await Notifications.requestPermissionsAsync()
    isGranted = (requestedPermissions as any).granted === true || (requestedPermissions as any).status === 'granted'
  }

  if (!isGranted) return null

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID

  const tokenData = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)
  const token = tokenData.data
  const currentToken = await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY)

  if (currentToken !== token) {
    await api.registerPushToken(token, Platform.OS)
    await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, token)
  }

  return token
}

export async function unregisterDevicePush() {
  const token = await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY)
  if (!token) return

  await api.removePushToken(token).catch(() => null)
  await AsyncStorage.removeItem(PUSH_TOKEN_STORAGE_KEY)
}
