# UniFix TI — Sistema de Diseño

## Mundo visual

**Consola técnica de precisión**: tipografía Space Grotesk + Manrope, datos en JetBrains Mono, acento naranja señal y superficies limpias. El **fondo por defecto es blanco**; el usuario puede cambiar el fondo entre **Blanco**, **Niebla** (azul claro) y **Grafito** (oscuro) desde el selector del header o del login. La elección se guarda en `localStorage` (`unifix-theme`) y se aplica antes del primer pintado con un script inline en `layout.tsx`.

## Temas de fondo (`data-theme` en `<html>`)

| Token | Blanco (default) | Niebla | Grafito |
|---|---|---|---|
| `--ink-950` (base) | `255 255 255` | `238 243 249` | `8 11 16` |
| `--ink-900` / `--card` | `247 248 250` / `255 255 255` | `230 238 247` / `255 255 255` | `11 15 22` / `16 21 30` |
| `--raised` | `243 245 248` | `241 246 251` | `21 28 39` |
| `--border` | `226 231 238` | `212 222 236` | `28 37 51` |
| `--subtle` / `--hover` | `237 241 246` / `242 245 249` | `228 236 246` / `233 240 249` | `33 43 59` / `28 38 53` |
| `--fg` | `15 23 42` | `14 27 46` | `243 246 250` |
| `--fg-soft` | `51 65 85` | `44 60 82` | `198 207 220` |
| `--fg-muted` | `82 95 114` | `76 94 118` | `154 167 185` |
| `--fg-faint` | `103 115 133` | `100 116 139` | `119 133 154` |
| `--signal` | `255 107 44` | `255 107 44` | `255 107 44` |
| `--signal-300` (texto acento) | `194 65 12` | `194 65 12` | `255 154 102` |
| `--on-signal` | `13 10 9` | `13 10 9` | `8 11 16` |
| `--on-danger` / `--on-ok` | blanco | blanco | oscuro |
| `--ok` / `--warn` / `--danger` / `--info` | oscuros (AA) | oscuros (AA) | luminosos |

Todos los colores de Tailwind se definen como `rgb(var(--token) / <alpha-value>)`, por lo que utilidades como `bg-card`, `text-fg-muted`, `border-subtle` o `bg-signal/10` se adaptan automáticamente. Reglas adicionales:

- Superficies/estados translúcidos usan `border-subtle`, `bg-hover`, `bg-subtle`, nunca `white/xx`.
- Texto sobre botones de acento/estado usa `text-on-signal`, `text-on-danger`, `text-on-ok` (nunca `text-white` fijo).
- Los colores de gráficos (Recharts) se leen de variables CSS (`--chart-report`, `--chart-resolved`, `--chart-grid`, `--chart-tick`).
- `ThemeSwitcher` (`web/src/components/theme-switcher.tsx`) expone 3 botones con `aria-pressed` y actualiza `data-theme`, `localStorage` y `<meta name="theme-color">`.

## Tipografía (next/font)

- **Display:** `Space Grotesk` (`font-display`): titulares, nombres de marca, cifras KPI.
- **Cuerpo/UI:** `Manrope` (`font-sans`, por defecto).
- **Datos:** `JetBrains Mono` (`font-mono`): fechas, IDs, contadores, etiquetas de métricas; usar `.tabular`.
- Escala: h1 26–32 px, títulos de card 16 px display semibold, cuerpo 13–15 px, etiquetas mono 10–11 px.

## Forma, profundidad y movimiento

- Tarjetas `rounded-2xl` con borde de 1 px (`border-border`), sin sombra; controles/inputs/botones `rounded-xl`; pills/badges `rounded-full`.
- Sombra solo en superficies flotantes (`shadow-popover` como variable CSS por tema).
- Botones: `:active` escala `0.97` (`.btn-press`), foco visible anillo `signal` (`.focus-ring`).
- Movimiento: un momento autoral en login (barrido geométrico tipo radar) y transiciones de página/stagger sutiles; curva `cubic-bezier(0.23, 1, 0.32, 1)`, 160–260 ms; popovers desde `top right` con escala desde `0.97`; todo respeta `prefers-reduced-motion`.
- Layout: sidebar fija de 248 px en `lg+`, header sticky de 60 px con título/fecha/selector de fondo/notificaciones/perfil; móvil con header compacto + drawer lateral. Contenido `max-w-[1280px]`.
- Kanban responsivo (tabs por etapa en móvil, 2×2 en tablet, 4 columnas + detalle sticky en `xl+`); tablas con scroll horizontal y cards en móvil.

## Componentes base (`web/src/components/ui`)

`Button` (default naranja, outline, secondary, ghost, destructive, link), `Card`, `Badge`, `Input`/`Textarea`/`Select` (`.field`), `PageIntro` + `IntroMetric` (sin eyebrows), `Table`, `Skeleton`, `ConfirmDialog`, `Toaster` (Radix), `RoleGuard`, `ThemeSwitcher`.

## Accesibilidad y contenido

- Contraste AA en los 3 temas; foco visible global; skip-link; `aria-label` en botones de icono; `aria-pressed` en selección/tema; `aria-expanded` en disparadores; cierre con Escape en popovers/drawer; `role="alert"` en errores.
- Impresión: `@media print` oculta el chrome (`.print-hide`) y deja solo las tarjetas QR (`.print-card`) en blanco y negro.
- Español con tildes correctas, sin anglicismos innecesarios; los controles nombran su acción; no inventar métricas ni reglas de gamificación.
