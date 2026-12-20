'use client'

import { RefObject, useEffect } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * Foco accesible para diálogos/popovers/drawers:
 * - Mueve el foco inicial dentro del panel.
 * - Atrapa Tab / Shift+Tab dentro del panel.
 * - Escape cierra.
 * - Al cerrar devuelve el foco al disparador.
 */
export function useDialogFocus(
  active: boolean,
  onClose: () => void,
  panelRef: RefObject<HTMLElement | null>,
  triggerRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!active) return
    const panel = panelRef.current
    if (!panel) return
    const panelEl: HTMLElement = panel
    const trigger = triggerRef?.current ?? null

    const getFocusable = () =>
      Array.from(panelEl.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el.getClientRects().length > 0,
      )

    const initialTimer = window.setTimeout(() => {
      const items = getFocusable()
      ;(items[0] || panelEl).focus({ preventScroll: true })
    }, 40)

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = getFocusable()
      if (items.length === 0) {
        event.preventDefault()
        panelEl.focus({ preventScroll: true })
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement
      const inside = current instanceof Node && panelEl.contains(current)
      if (event.shiftKey) {
        if (current === first || current === panelEl || !inside) {
          event.preventDefault()
          last.focus()
        }
      } else if (current === last || !inside) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.clearTimeout(initialTimer)
      document.removeEventListener('keydown', onKeyDown, true)
      if (trigger && trigger.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }
  }, [active, onClose, panelRef, triggerRef])
}
