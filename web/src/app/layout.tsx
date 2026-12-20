import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono, Manrope, Space_Grotesk } from 'next/font/google'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

const sans = Manrope({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' })

const themeScript = `(function(){try{var t=localStorage.getItem('unifix-theme');if(t!=='light'&&t!=='mist'&&t!=='dark'){t='light';}document.documentElement.dataset.theme=t;var c={light:'#ffffff',mist:'#eef3f9',dark:'#080b10'}[t];if(c){var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',c);}}}catch(e){document.documentElement.dataset.theme='light';}})();`

export const metadata: Metadata = {
  title: {
    default: 'UniFix TI — Gestión de incidentes FIC UTMACH',
    template: '%s · UniFix TI',
  },
  description: 'Plataforma de gestión de incidentes y activos de la Facultad de Ingeniería Civil, UTMACH.',
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="bg-ink-950 font-sans text-fg antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Toaster>{children}</Toaster>
      </body>
    </html>
  )
}
