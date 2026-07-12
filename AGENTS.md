# UniFix TI

Sistema de gestión de incidentes para la Facultad de Ingeniería Civil — Universidad Técnica de Machala. Tres capas: backend, web y mobile. Sin monorepo tooling — cada paquete es independiente.

**Proyecto para INNOVA UTMACH 2026 — Eje: Tecnología e Ingeniería**

## Backend (NestJS + Prisma + PostgreSQL)

- **DB:** PostgreSQL 16, connection string en `backend/.env` (DATABASE_URL)
- **Puerto:** 3002
- **Build output:** `dist/src/main.js` (no `dist/main.js`)
- `natural` npm package para AI classifier. Si falta: `npm install natural --ignore-scripts`

### Comandos

```bash
cd backend
npx prisma generate          # después de cambiar schema
npx prisma migrate dev       # crear + aplicar migraciones
npx prisma db seed           # seed: users, buildings, classrooms, assets, tickets
npm run build                # output a dist/src/main.js
node dist/src/main.js        # production
npm run dev                  # dev con watch
```

### Auth / Roles

Tres roles: `ADMIN`, `TECHNICIAN`, `STUDENT`. JWT via Passport. Roles enforced a nivel controller:

- **tickets:** estudiantes ven solo los suyos, pueden crear; técnicos toman/resuelven/cierran; admins full CRUD + delete
- **analytics:** estudiantes ven stats limitados, técnicos y admins ven todo
- **users:** solo admins
- **gamification:** todos
- **qrcode:** solo admins y técnicos
- **classrooms:** todos (lectura), admins y técnicos (escritura)

### API Routes

- `POST /api/auth/login` → JWT
- `POST /api/auth/register`
- `GET /api/tickets` (filtrado por rol), `POST /api/tickets`, `PUT /api/tickets/:id`, `DELETE /api/tickets/:id`
- `GET /api/tickets/my` — tickets del usuario autenticado
- `GET /api/analytics/kpis`, `/trends`, `/predictions`, `/top-assets` (role-scoped)
- `GET /api/buildings`, `GET /api/classrooms`, `GET /api/classrooms/:id/map`
- `GET /api/qrcode/:classroomId` — genera QR como imagen
- `POST /api/ai-classifier/classify` — NLP para categorización de tickets
- `GET /api/gamification/leaderboard`, `/my-stats`
- `GET /api/notifications`, `/unread-count`, `PUT /read-all`
- `GET /api/users` (admin only)

### Credenciales de prueba

| Email | Rol | Nombre |
|-------|-----|--------|
| admin@unifix.com | ADMIN | — |
| tec1@unifix.com | TECHNICIAN | — |
| tec2@unifix.com | TECHNICIAN | — |
| est1@unifix.com | STUDENT | Juan Estudiante |
| est2@unifix.com | STUDENT | — |

Todas las contraseñas: `123456`

### Datos seed

- 5 usuarios (1 admin, 2 técnicos, 2 estudiantes)
- 3 edificios reales FIC: Edificio Principal UAIC, Edificio Administrativo FIC, Bloque 1-B
- 6 aulas/laboratorios con pisos y tipos
- ~251 activos distribuidos en los espacios
- 50 tickets históricos con diferentes estados y prioridades

## Web (Next.js 14 + Tailwind)

- **Puerto:** 3001 (para QA y desarrollo), default 3000
- **API_URL:** `http://localhost:3002/api` (configurado en `src/lib/api.ts`)
- App Router con route groups: `(auth)/login` y `(dashboard)/*`
- **Theme:** Light — fondo `#f7f4f0` (crema cálido), cards `#ffffff`, accents amber/warm

### Comandos

```bash
cd web
npm run dev        # dev server
npm run build      # production build
npm run start      # serve production (default port 3000)
npm run start -- -p 3001  # serve en puerto 3001
npm run lint       # eslint
```

### Design System

- **Background:** `bg-base = #f7f4f0` (crema cálido)
- **Cards:** `bg-card = #ffffff`
- **Raised:** `bg-raised = #f0ece7`
- **Border:** `border-border = #e5e0da`
- **Accents:** warm-50 a warm-900 (amber/orange)
- **Text:** stone-800 (primary), stone-500 (secondary), stone-400 (muted)
- Componentes: Card, Badge, Button, Table, PageIntro, Input
- Charts: Recharts con colores amber/emerald sobre fondo light

### Role-based access

- `src/lib/roles.ts` — rutas permitidas por rol, helpers (`canAccessRoute`, `canManageTickets`, etc.)
- `src/components/ui/role-guard.tsx` — guard client-side con redirect pre-hydration
- Nav en `(dashboard)/layout.tsx` filtra links por rol
- Dashboard se adapta: admin ve analytics, estudiante ve sus tickets/stats
- Route guard en server-side redirige a página permitida

### Páginas

| Ruta | Descripción | Roles |
|------|-------------|-------|
| `/login` | Login con credenciales demo | Público |
| `/` | Dashboard principal con métricas, charts, tabla | Todos |
| `/tickets` | Kanban de incidentes + detalle | Todos (vista adaptada) |
| `/analytics` | Charts, predicciones, narrativa pitch | ADMIN, TECHNICIAN |
| `/classrooms` | Mapa interactivo de aulas + activos | Todos |
| `/qrcodes` | Generación y descarga de QR | ADMIN, TECHNICIAN |
| `/gamification` | Leaderboard y ranking | Todos |
| `/users` | Roster de usuarios | ADMIN |

### QA Testing

```bash
cd pwqa (C:\Users\leive\AppData\Local\Temp\opencode\pwqa)
node qa-web.js           # 11 tests: admin nav, student restrictions, tech nav
node student-test.js     # 17 tests: flujo completo estudiante
```

## Mobile (Expo SDK 51)

- **Entry:** `expo-router/entry` (debe coincidir con `main` en package.json)
- `react-native-screens` requiere `--ignore-scripts` en npm install
- **Puerto API:** hardcoded a `localhost:3002` en `mobile/lib/api.ts`

### Comandos

```bash
cd mobile
npx expo start          # dev server
npx expo start --web    # web target (necesita react-native-web + react-dom)
npx tsc --noEmit        # type check
npx expo-doctor         # validar compatibilidad SDK (debe ser 17/17)
npx expo export --platform web  # export estático web
```

### Errores comunes

- `npm install` falla en deps nativas (bcrypt, etc.) en Windows → usar `--ignore-scripts`
- Después de install limpio, correr `npx expo-doctor`
- Si `expo export --platform web` falla con "unable to resolve module ../../App", verificar que `package.json` `main` sea `"expo-router/entry"`

## Arquitectura

- **Sin shared code** entre paquetes — backend, web y mobile son independientes
- **Real-time:** Socket.IO para actualizaciones de tickets (gateway en `tickets.gateway.ts`)
- **DB seeding:** `npx prisma db seed` desde backend (5 users, 3 buildings, 6 classrooms, ~251 assets, 50 tickets)
- **Docker Compose** disponible para producción
- **`docs/`** directorio existe pero vacío

## Docker (Producción)

### Comandos

```bash
# Build e iniciar todos los servicios
docker compose up -d --build

# Ver logs
docker compose logs -f

# Detener servicios
docker compose down

# Detener y eliminar volúmenes
docker compose down -v

# Rebuild específico
docker compose up -d --build backend
docker compose up -d --build web
```

### Servicios

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| nginx | 80 | Reverse proxy + rate limiting + gzip |
| backend | 3000 | NestJS API |
| web | 3001 | Next.js frontend |
| db | 5432 | PostgreSQL 16 |

### Variables de entorno

Copiar `.env.example` a `.env` en la raíz del proyecto para personalizar:
- `DB_PASSWORD` — contraseña de PostgreSQL
- `JWT_SECRET` — secreto para tokens JWT

## QA Tests

### Playwright E2E (26 tests — all passing)

| Suite | Tests | Description |
|-------|-------|-------------|
| auth.spec.ts | 5 | Login page, admin/tech/student login, invalid credentials |
| admin.spec.ts | 8 | Dashboard nav, metrics, all admin pages |
| student.spec.ts | 8 | Limited nav, dashboard, route guards, gamification |
| tech.spec.ts | 5 | Tech nav, dashboard, classrooms, qrcodes, route guards |

```bash
cd web
npx playwright test --reporter=list   # run all 26 tests
```

### qa-web.js (11 tests)

| Test | Descripción |
|------|-------------|
| Admin nav | Ve Radar, Equipo, QR |
| Admin tickets | Page carga correctamente |
| Admin analytics | Page carga correctamente |
| Admin users | Page carga correctamente |
| Admin qrcodes | Page carga correctamente |
| Student nav | No ve Radar, Equipo, QR |
| Student route guard | Analytics redirige a tickets |
| Student tickets | Texto adaptado "Seguimiento de tus reportes" |
| Tech nav | Ve Radar y QR, no ve Equipo |
| Classrooms | Page carga correctamente |
| Tech qrcodes | Page carga correctamente |

### student-test.js (17 tests)

Tests completos del flujo estudiante: login, dashboard, nav restringida, métricas, kanban, sin botones de gestión, route guards (analytics, users, qrcodes), detalle de ticket, gamification, leaderboard, classrooms, mapa del aula.

## Si algo falla

- **Backend no inicia:** verificar `dist/src/main.js` existe (`npm run build`), verificar `.env` DATABASE_URL y PORT
- **Web 404 en chunks:** matar procesos node en el puerto, rebuild
- **Mobile no instala:** usar `--ignore-scripts`
- **Prisma errors:** correr `npx prisma generate` primero, luego `npx prisma migrate dev`
- **Login falla en QA:** verificar que backend esté en puerto 3002 y web en 3001, que API_URL en `api.ts` apunte a `localhost:3002/api`
- **Puerto 3001 ocupado:** `netstat -ano | findstr :3001` y matar el proceso con `Stop-Process -Id <PID> -Force`
