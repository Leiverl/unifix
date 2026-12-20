'use client'

import { useEffect, useState } from 'react'
import { Cloud, Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ThemeId = 'light' | 'mist' | 'dark'

export const THEME_STORAGE_KEY = 'unifix-theme'

const themes: Array<{ id: ThemeId; label: string; hint: string; icon: typeof Sun; themeColor: string }> = [
  { id: 'light', label: 'Blanco', hint: 'Fondo claro', icon: Sun, themeColor: '#ffffff' },
  { id: 'mist', label: 'Niebla', hint: 'Azul claro', icon: Cloud, themeColor: '#eef3f9' },
  { id: 'dark', label: 'Grafito', hint: 'Modo oscuro', icon: Moon, themeColor: '#080b10' },
]

export function ThemeSwitcher({ className }: { className?: string }) {
  const [theme, setTheme] = useState<ThemeId>('light')

  useEffect(() => {
    const current = document.documentElement.dataset.theme
    if (current === 'light' || current === 'mist' || current === 'dark') {
      setTheme(current)
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'mist' || event.newValue === 'dark')) {
        setTheme(event.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function choose(next: ThemeId) {
    setTheme(next)
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Sin almacenamiento disponible: el cambio aplica solo a esta sesión.
    }
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', themes.find((item) => item.id === next)?.themeColor || '#ffffff')
  }

  return (
    <div
      role="group"
      aria-label="Fondo de la interfaz"
      className={cn('inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-1', className)}
    >
      {themes.map((item) => {
        const Icon = item.icon
        const active = theme === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => choose(item.id)}
            aria-pressed={active}
            aria-label={`Fondo ${item.label}`}
            title={`${item.label} · ${item.hint}`}
            className={cn(
              'focus-ring btn-press flex h-9 w-9 items-center justify-center rounded-full transition-colors',
              active ? 'bg-fg text-ink-950' : 'text-fg-faint hover:bg-hover hover:text-fg',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
