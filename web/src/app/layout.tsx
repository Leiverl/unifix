import type { Metadata } from 'next'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

export const metadata: Metadata = {
  title: 'UniFix TI — Dashboard',
  description: 'Sistema de Gestion de Incidentes UTMACH',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Toaster>{children}</Toaster>
      </body>
    </html>
  )
}
