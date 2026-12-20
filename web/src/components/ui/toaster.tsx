'use client'

import * as Toast from '@radix-ui/react-toast'
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { createContext, useCallback, useContext, useState } from 'react'
import { cn } from '@/lib/utils'

type ToastVariant = 'success' | 'error' | 'info'

interface ToastData {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastContextValue {
  toast: (data: Omit<ToastData, 'id'>) => void
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

const icons: Record<ToastVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const styles: Record<ToastVariant, string> = {
  success: 'border-ok/25 bg-ink-850',
  error: 'border-danger/25 bg-ink-850',
  info: 'border-signal/25 bg-ink-850',
}

const iconStyles: Record<ToastVariant, string> = {
  success: 'text-ok',
  error: 'text-danger',
  info: 'text-signal-300',
}

export function Toaster({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([])

  const addToast = useCallback((data: Omit<ToastData, 'id'>) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((current) => [...current, { ...data, id }])
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      <Toast.Provider swipeDirection="right" duration={4200}>
        {children}
        {toasts.map((item) => {
          const Icon = icons[item.variant]
          return (
            <Toast.Root
              key={item.id}
              open
              onOpenChange={(open) => { if (!open) removeToast(item.id) }}
              className={cn(
                'flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-popover animate-fade-in',
                styles[item.variant],
              )}
            >
              <Icon className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', iconStyles[item.variant])} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <Toast.Title className="text-sm font-semibold text-fg">{item.title}</Toast.Title>
                {item.description && (
                  <Toast.Description className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">{item.description}</Toast.Description>
                )}
              </div>
              <Toast.Close
                aria-label="Cerrar notificación"
                className="focus-ring -mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Toast.Close>
            </Toast.Root>
          )
        })}
        <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  )
}
