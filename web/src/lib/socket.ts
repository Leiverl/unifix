import { useEffect, useRef } from 'react'
import { api, ApiNotification } from './api'

/**
 * En AWS Amplify Gen 3 (plan Basic) el compute no soporta WebSockets.
 * Las notificaciones en tiempo real se reemplazan por polling cada 20 s.
 */
export function useSocketNotifications(onNotification?: (notification: ApiNotification) => void) {
  const callbackRef = useRef(onNotification)
  callbackRef.current = onNotification

  useEffect(() => {
    let stopped = false
    let seen: Set<string> | null = null

    let inFlight = false

    async function poll() {
      if (typeof window === 'undefined' || !localStorage.getItem('token')) return
      if (document.visibilityState === 'hidden' || inFlight) return
      inFlight = true
      try {
        const items = await api.getNotifications()
        if (stopped) return
        if (seen === null) {
          seen = new Set(items.map((n) => n.id))
          return
        }
        for (const notification of items) {
          if (!seen.has(notification.id)) {
            seen.add(notification.id)
            callbackRef.current?.(notification)
          }
        }
      } catch {
        // Ignorar errores transitorios del polling
      } finally {
        inFlight = false
      }
    }

    const baseline = setTimeout(poll, 5000)
    const timer = setInterval(poll, 20000)
    return () => {
      stopped = true
      clearTimeout(baseline)
      clearInterval(timer)
    }
  }, [])
}
