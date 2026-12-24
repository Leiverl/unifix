# UniFix TI — Sistema de Diseño

## Idea rectora

La interfaz toma prestado el lenguaje de un plano de obra y de una mesa de instrumentos: retícula fina, medidas en monoespaciada, un solo acento naranja señal y superficies limpias. El fondo por defecto es blanco; quien usa la app puede cambiarlo a **Niebla** (azul claro) o **Grafito** (oscuro) desde el selector del header o del login. La preferencia se guarda en `localStorage` (`unifix-theme`) y se aplica antes del primer pintado con un script inline en `layout.tsx`.

## Temas (`data-theme` en `<html>`)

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
| `--fg-faint` | `93 105 124` | `91 105 128` | `134 148 168` |
| `--signal` | `255 107 44` | `255 107 44` | `255 107 44` |
| `--signal-300` (texto de acento) | `173 58 13` | `173 58 13` | `255 154 102` |
| `--on-signal` | `13 10 9` | `13 10 9` | `8 11 16` |
| `--on-danger` / `--on-ok` | blanco | blanco | oscuro |
| `--ok` | `7 107 71` | `7 107 71` | `61 220 151` |
| `--warn` | `146 64 14` | `146 64 14` | `245 194 75` |
| `--danger` | `180 35 24` | `180 35 24` | `255 107 107` |
| `--info` | `29 78 216` | `29 78 216` | `110 168 255` |

Reglas de implementación:

- Los colores de Tailwind se declaran como `rgb(var(--token) / <alpha-value>)`. Clases como `bg-card`, `text-fg-muted`, `border-subtle` o `bg-signal/10` cambian con el tema sin tocar componentes.
- Estados y bordes suaves usan `border-subtle`, `bg-hover`, `bg-subtle`; no se escriben clases `white/xx`.
- Texto sobre botones de acento o estado usa `text-on-signal`, `text-on-danger` y `text-on-ok`.
- Los gráficos Recharts leen sus colores de `--chart-report`, `--chart-resolved`, `--chart-grid` y `--chart-tick`.
- `ThemeSwitcher` (`web/src/components/theme-switcher.tsx`) expone tres botones con `aria-pressed` y actualiza `data-theme`, `localStorage` y `<meta name="theme-color">`.

## Tipografía (next/font)

- **Títulos y cifras:** `Archivo` (`font-display`, tracking `-0.02em`).
- **Texto e interfaz:** `IBM Plex Sans` (`font-sans`).
- **Datos, fechas y etiquetas:** `IBM Plex Mono` (`font-mono`) con `.tabular` para números.
- Escala: h1 26–32 px (login 42–52 px), títulos de tarjeta 16 px, cuerpo 13–15 px, etiquetas mono 10–11 px.

## Forma, profundidad y movimiento

- Tarjetas `rounded-2xl` con borde de 1 px y sin sombra; controles, inputs y botones `rounded-xl`; badges y pills `rounded-full`.
- Sombra solo en superficies flotantes (`shadow-popover`, definida por tema).
- Botones con `:active` a escala `0.97` (`.btn-press`) y foco visible con anillo `signal-300` (`.focus-ring`).
- Movimiento medido: transición de página y entrada de estadísticas (160–280 ms, curva `cubic-bezier(0.23, 1, 0.32, 1)`), popovers con origen arriba a la derecha desde escala `0.97`, drawer móvil con curva `cubic-bezier(0.32, 0.72, 0, 1)`. Todo respeta `prefers-reduced-motion`.
- Retícula de plano (`.blueprint`) en el plano de aula del login y en el mapa de aula. Reemplaza el antiguo resplandor radial.
- Layout: sidebar de 248 px en `lg+`, header sticky de 60 px con título de sección, fecha, selector de fondo, notificaciones y perfil. En móvil hay header compacto y drawer lateral. El contenido se centra en `max-w-[1280px]`.

## Patrones de página

- **Login:** panel izquierdo con titular, plano de aula dibujado con la retícula del sistema y conteo real de aulas, activos e incidentes; panel derecho con el formulario, cuentas demo y selector de fondo.
- **Panel (`/`):** saludo con el estado actual, `StatStrip` con cuatro indicadores en un solo panel dividido por líneas finas, gráfico de actividad, activos con más tickets y tabla de incidentes recientes.
- **Incidentes:** kanban de cuatro columnas con arrastrar y soltar, detalle sticky en `xl+`, pestañas por etapa en móvil (grid 2×2), búsqueda y contador.
- **Aulas:** selector con búsqueda, mapa técnico con estado por punto de color, edición de layout ordenada, ficha del activo y formulario con síntomas rápidos más sugerencia de prioridad por IA.
- **Analítica y Usuarios:** `StatStrip` común, gráficos con resumen textual y tablas con versión en tarjetas para móvil.
- **Logros:** podio con jerarquía y resumen personal del usuario en sesión.
- **QR:** carga individual por aula con reintento, descarga PNG e impresión limpia.

## Componentes base (`web/src/components/ui`)

`Button` (default naranja, outline, secondary, ghost, destructive, link), `Card`, `Badge`, `Input`/`Textarea`/`Select` (`.field`), `PageIntro`, `StatStrip`, `Table`, `Skeleton`, `ConfirmDialog`, `Toaster` (Radix), `RoleGuard`, `ThemeSwitcher`.

## Accesibilidad y contenido

- Contraste AA en los tres temas; foco visible global; skip-link; `aria-label` en botones de icono; `aria-pressed` en selección y tema; `aria-expanded` en disparadores; focus trap con Escape y retorno de foco en notificaciones, perfil, drawer móvil y diálogo de cierre de sesión; `role="alert"` en errores.
- Impresión: `@media print` oculta el chrome (`.print-hide`) y deja solo las tarjetas QR (`.print-card`) en blanco y negro.
- Español con tildes correctas y sin anglicismos innecesarios. Los controles nombran su acción y las cifras salen de la API; no se inventan métricas ni reglas de gamificación.
