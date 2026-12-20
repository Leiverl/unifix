'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'default'
  onConfirm: () => void
  loading?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-ink-850 p-6 shadow-popover animate-slide-in-top">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                variant === 'danger' ? 'border-danger/25 bg-danger/10 text-danger' : 'border-signal/25 bg-signal/10 text-signal-300',
              )}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-display text-lg font-semibold tracking-tight text-fg">{title}</Dialog.Title>
              <Dialog.Description className="mt-1.5 text-sm leading-relaxed text-fg-muted">{description}</Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Cerrar"
              className="focus-ring -mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-fg-faint transition-colors hover:bg-hover hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close className="btn-press focus-ring h-10 rounded-xl border border-border px-4 text-sm font-medium text-fg-soft hover:bg-hover">
              {cancelLabel}
            </Dialog.Close>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={cn(
                'btn-press focus-ring flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50',
                variant === 'danger'
                  ? 'bg-danger text-on-danger hover:bg-danger/90'
                  : 'bg-signal text-on-signal hover:bg-signal-400',
              )}
            >
              {loading && (
                <span
                  className={cn(
                    'h-4 w-4 animate-spin-slow rounded-full border-2',
                    variant === 'danger' ? 'border-on-danger/25 border-t-on-danger' : 'border-on-signal/25 border-t-on-signal',
                  )}
                />
              )}
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
