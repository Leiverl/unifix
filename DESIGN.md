# UniFix TI — Sistema de Diseño

## Mundo visual

**Consola técnica de precisión**: grafito profundo, acento naranja señal y datos en monoespaciada. El tema evoca instrumentos de ingeniería y mesas de control sin caer en plantillas "dashboard claro + tarjetas pastel". Es un producto operativo (modo Operate) con un momento de marca cuidado en el login.

## Tokens

### Color

| Token | Valor | Uso |
|---|---|---|
| `ink-950` | `#080B10` | Fondo de la app |
| `ink-900` | `#0B0F16` | Sidebar / paneles internos |
| `ink-850` | `#10151E` | Popovers / superficies elevadas |
| `card` | `#10151E` | Tarjetas (`bg-card`) |
| `raised` | `#151C27` | Controles y elementos internos |
| `border` | `#1C2533` | Bordes y divisores |
| `fg` / `fg-soft` / `fg-muted` / `fg-faint` | `#F3F6FA` / `#C6CFDC` / `#9AA7B9` / `#77859A` | Jerarquía de texto |
| `signal` | `#FF6B2C` | Único acento de marca (acciones, foco, selección) |
| `ok` | `#3DDC97` | Operativo / resuelto / éxito |
| `warn` | `#F5C24B` | Mantenimiento / prioridad media |
| `danger` | `#FF6B6B` | Crítico / dañado / errores |
| `info` | `#6EA8FF` | En progreso / información |

Regla: los colores de estado son semánticos; no se usan como decoración ni para "pintar" tarjetas completas.

### Tipografía (next/font, autohospedada en build)

- **Display:** `Space Grotesk` (`font-display`): titulares, nombres de marca, cifras KPI.
- **Cuerpo/UI:** `Manrope` (`font-sans`, por defecto).
- **Datos:** `JetBrains Mono` (`font-mono`): fechas, IDs, contadores, etiquetas de métricas; usar `.tabular`.
- Escala: h1 26–32 px, títulos de card 16 px display semibold, cuerpo 13–15 px, etiquetas mono 10–11 px.

### Forma y profundidad

- Tarjetas `rounded-2xl` con borde de 1 px (`border-border`), sin sombra (elevación por borde, no doble declaración).
- Controles/inputs/botones `rounded-xl`; pills/badges `rounded-full`.
- Sombra solo en superficies flotantes (`shadow-popover`: popovers, diálogos, toasts).
- Botones: `:active` escala `0.97` (`.btn-press`), foco visible anillo `signal` (`.focus-ring`).
- Separación: grupos apretados dentro de tarjetas, aire generoso entre secciones (`space-y-6`, `gap-5`).

### Componentes base (`web/src/components/ui`)

- `Button` (default naranja con texto oscuro, outline, secondary, ghost, destructive, link), `Card`, `Badge`, `Input`/`Textarea`/`Select` (`.field`), `PageIntro` + `IntroMetric` (sin eyebrows), `Table` oscura, `Skeleton`, `ConfirmDialog`, `Toaster` (Radix), `RoleGuard`.

### Movimiento

- Un solo momento autoral en login (barrido geométrico tipo radar) y transiciones de página/stagger sutiles en métricas.
- Curva estándar `cubic-bezier(0.23, 1, 0.32, 1)`, 160–260 ms; drawer móvil `cubic-bezier(0.32, 0.72, 0, 1)`.
- Popovers: origen `top right`, escala desde `0.97` (nunca desde 0).
- Todo respeta `prefers-reduced-motion` (CSS global + `useReducedMotion`).

### Layout

- App shell: sidebar fija de 248 px en `lg+`, header sticky de 60 px con título de sección, fecha y acciones de usuario; en móvil header compacto + drawer lateral.
- Contenido centrado `max-w-[1280px]`, padding 16–32 px.
- Kanban responsivo (tabs por etapa en móvil, 2×2 en tablet, 4 columnas + detalle sticky en `xl+`).
- Tablas con scroll horizontal `scroll-thin` y vista de tarjetas en móvil.

### Accesibilidad

- Contraste AA: texto principal/atenuado sobre superficies oscuras; acento naranja con texto oscuro.
- Focus visible global (`:focus-visible` 2 px `signal`), skip-link, `aria-label` en botones de icono, `aria-pressed` en tarjetas seleccionadas, `aria-expanded` en disparadores, cierre con Escape en popovers y drawer, `role="alert"` en errores.
- Impresión: `@media print` oculta el chrome (`.print-hide`) y deja solo las tarjetas QR (`.print-card`) en blanco y negro.

## Reglas de contenido

- Español con tildes correctas; evitar anglicismos ("hotspot" → "foco", "engagement" → "participación").
- Los controles nombran su acción ("Abrir ticket en este activo", "Guardar perfil").
- No usar etiquetas eyebrow/kicker decorativas sobre títulos; la jerarquía la da el título.
- No inventar métricas, predicciones ni reglas de gamificación.
