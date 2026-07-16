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
  success: 'border-emerald-200 bg-emerald-50',
  error: 'border-rose-200 bg-rose-50',
  info: 'border-warm-200 bg-warm-50',
}

const iconStyles: Record<ToastVariant, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  info: 'text-warm-600',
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
      <Toast.Provider>
        {children}
        {toasts.map((item) => {
          const Icon = icons[item.variant]
          return (
            <Toast.Root
              key={item.id}
              open
              onOpenChange={(open) => { if (!open) removeToast(item.id) }}
              className={cn(
                'flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-right-full',
                styles[item.variant],
              )}
            >
              <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', iconStyles[item.variant])} />
              <div className="flex-1 min-w-0">
                <Toast.Title className="text-sm font-medium text-stone-800">{item.title}</Toast.Title>
                {item.description && (
                  <Toast.Description className="mt-0.5 text-sm text-stone-600">{item.description}</Toast.Description>
                )}
              </div>
              <Toast.Close className="shrink-0 rounded-md p-0.5 text-stone-400 hover:text-stone-700">
                <X className="h-4 w-4" />
              </Toast.Close>
            </Toast.Root>
          )
        })}
        <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[min(380px,calc(100vw-2rem))] outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  )
}
