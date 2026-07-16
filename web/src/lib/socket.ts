import { useEffect } from 'react'
import { io, Socket } from 'socket.io-client'

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      auth: { token: typeof window !== 'undefined' ? localStorage.getItem('token') : '' },
      transports: ['websocket'],
    })
  }
  return socket
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null }
}

export function joinUserRoom(userId: string) {
  const s = getSocket()
  s.emit('joinRoom', `user-${userId}`)
}

export function useSocketTickets(onTicketCreated?: (ticket: any) => void, onTicketUpdated?: (ticket: any) => void) {
  useEffect(() => {
    const s = getSocket()

    s.on('ticket.created', (ticket: any) => {
      onTicketCreated?.(ticket)
    })
    s.on('ticket.updated', (ticket: any) => {
      onTicketUpdated?.(ticket)
    })
    s.on('ticket.resolved', (ticket: any) => {
      onTicketUpdated?.(ticket)
    })

    return () => {
      s.off('ticket.created')
      s.off('ticket.updated')
      s.off('ticket.resolved')
    }
  }, [onTicketCreated, onTicketUpdated])
}

export function useSocketNotifications(onNotification?: (notification: any) => void) {
  useEffect(() => {
    const s = getSocket()

    s.on('notification', (notification: any) => {
      onNotification?.(notification)
    })

    return () => {
      s.off('notification')
    }
  }, [onNotification])
}
