import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono, Manrope, Space_Grotesk } from 'next/font/google'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

const sans = Manrope({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'UniFix TI — Gestión de incidentes FIC UTMACH',
    template: '%s · UniFix TI',
  },
  description: 'Plataforma de gestión de incidentes y activos de la Facultad de Ingeniería Civil, UTMACH.',
}

export const viewport: Viewport = {
  themeColor: '#080B10',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${display.variable} ${mono.variable} dark`}>
      <body className="bg-ink-950 font-sans text-fg antialiased">
        <Toaster>{children}</Toaster>
      </body>
    </html>
  )
}
