import type { Config } from 'tailwindcss'

const rgb = (name: string) => `rgb(var(${name}) / <alpha-value>)`

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Superficies (varían según el tema: claro / niebla / grafito)
        ink: {
          950: rgb('--ink-950'),
          900: rgb('--ink-900'),
          850: rgb('--ink-850'),
          800: rgb('--ink-800'),
          700: rgb('--ink-700'),
          600: rgb('--ink-600'),
        },
        base: rgb('--ink-950'),
        card: rgb('--card'),
        raised: rgb('--raised'),
        border: rgb('--border'),
        subtle: rgb('--subtle'),
        hover: rgb('--hover'),
        // Texto
        fg: {
          DEFAULT: rgb('--fg'),
          soft: rgb('--fg-soft'),
          muted: rgb('--fg-muted'),
          faint: rgb('--fg-faint'),
        },
        // Acento de marca (naranja señal)
        signal: {
          DEFAULT: rgb('--signal'),
          50: 'rgb(var(--signal) / 0.08)',
          100: 'rgb(var(--signal) / 0.14)',
          200: 'rgb(var(--signal) / 0.28)',
          300: rgb('--signal-300'),
          400: rgb('--signal-400'),
          500: rgb('--signal'),
          600: rgb('--signal-600'),
          700: rgb('--signal-700'),
        },
        // Texto sobre superficies de acento / estado
        'on-signal': rgb('--on-signal'),
        'on-danger': rgb('--on-danger'),
        'on-ok': rgb('--on-ok'),
        // Estados funcionales
        ok: rgb('--ok'),
        warn: rgb('--warn'),
        danger: rgb('--danger'),
        info: rgb('--info'),
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        popover: 'var(--shadow-popover)',
        focus: '0 0 0 3px rgb(var(--signal) / 0.28)',
      },
      backgroundImage: {
        'signal-glow': 'radial-gradient(120% 90% at 100% 0%, rgb(var(--signal) / var(--signal-glow-alpha)) 0%, rgba(255, 107, 44, 0) 55%)',
        'grid-dots': 'radial-gradient(rgb(var(--grid-dot) / var(--grid-dot-alpha)) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-sm': '22px 22px',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out-quart': 'cubic-bezier(0.77, 0, 0.175, 1)',
        drawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      animation: {
        'fade-in': 'fade-in 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
        'slide-in-top': 'slide-in-from-top 0.2s cubic-bezier(0.23, 1, 0.32, 1)',
        'spin-slow': 'spin 1.1s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
}
export default config
