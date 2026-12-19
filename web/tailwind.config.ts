import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Superficies del sistema (grafito / consola técnica)
        ink: {
          950: '#080B10',
          900: '#0B0F16',
          850: '#10151E',
          800: '#151C27',
          700: '#1C2533',
          600: '#283345',
        },
        // Acento de marca (naranja señal)
        signal: {
          DEFAULT: '#FF6B2C',
          50: 'rgba(255, 107, 44, 0.10)',
          100: 'rgba(255, 107, 44, 0.16)',
          200: 'rgba(255, 107, 44, 0.28)',
          300: '#FF9A66',
          400: '#FF8550',
          500: '#FF6B2C',
          600: '#F0561A',
          700: '#C74512',
        },
        // Tokens semánticos
        base: '#080B10',
        card: '#10151E',
        raised: '#151C27',
        border: '#1C2533',
        // Texto
        fg: {
          DEFAULT: '#F3F6FA',
          soft: '#C6CFDC',
          muted: '#9AA7B9',
          faint: '#77859A',
        },
        // Estados funcionales
        ok: '#3DDC97',
        warn: '#F5C24B',
        danger: '#FF6B6B',
        info: '#6EA8FF',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'popover': '0 24px 64px -16px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.06)',
        'focus': '0 0 0 3px rgba(255, 107, 44, 0.28)',
      },
      backgroundImage: {
        'signal-glow': 'radial-gradient(120% 90% at 100% 0%, rgba(255, 107, 44, 0.12) 0%, rgba(255, 107, 44, 0) 55%)',
        'grid-dots': 'radial-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-sm': '22px 22px',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out-quart': 'cubic-bezier(0.77, 0, 0.175, 1)',
        'drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      animation: {
        'fade-in': 'fade-in 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
        'slide-in-top': 'slide-in-from-top 0.2s cubic-bezier(0.23, 1, 0.32, 1)',
        'spin-slow': 'spin 1.1s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        'shimmer': 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
}
export default config
