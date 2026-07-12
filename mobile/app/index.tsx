import { useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { Redirect } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { colors } from '../lib/colors'

export default function Index() {
  const [ready, setReady] = useState(false)
  const [hasToken, setHasToken] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem('token').then((token) => {
      setHasToken(!!token)
      setReady(true)
    })
  }, [])

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primaryDark }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    )
  }

  return <Redirect href={hasToken ? '/(main)/report/scanner' : '/(auth)/login'} />
}
