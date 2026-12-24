import type { Metadata, Viewport } from 'next'
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' })
const display = Archivo({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono', display: 'swap' })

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
