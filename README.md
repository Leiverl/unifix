# UniFix TI

Sistema de gestión de incidentes para la Facultad de Ingeniería Civil — Universidad Técnica de Machala.

**Proyecto para INNOVA UTMACH 2026 — Eje: Tecnología e Ingeniería**

## Arquitectura

Tres capas independientes (sin monorepo tooling):

| Capa | Tech Stack | Puerto |
|------|------------|--------|
| **Backend** | NestJS + pg + PostgreSQL 16 | 3002 |
| **Web** | Next.js 15 + Tailwind CSS | 3001 |
| **Mobile** | Expo SDK 51 (React Native) | — |

---

## Inicio Rápido

### Prerrequisitos
- Node.js 20+
- PostgreSQL 16
- Docker (opcional, para producción)

### Desarrollo Local

```bash
# 1. Backend
cd backend
cp .env.example .env          # Configurar DATABASE_URL
npm install
psql "$DATABASE_URL" -f supabase-schema.sql   # Crear esquema en PostgreSQL
npm run db:seed               # Carga datos de prueba
npm run dev                   # http://localhost:3002

# 2. Web (en otra terminal)
cd web
npm install
npm run dev                   # http://localhost:3001

# 3. Mobile (en otra terminal)
cd mobile
npm install --ignore-scripts
npx expo start                # Escanear QR con Expo Go
```

### Credenciales de Prueba

| Email | Rol | Contraseña |
|-------|-----|------------|
| `admin@unifix.com` | ADMIN | `123456` |
| `tec1@unifix.com` | TECHNICIAN | `123456` |
| `tec2@unifix.com` | TECHNICIAN | `123456` |
| `est1@unifix.com` | STUDENT | `123456` |
| `est2@unifix.com` | STUDENT | `123456` |

---

## Backend (NestJS)

### Comandos Principales

```bash
cd backend

# Base de datos
psql "$DATABASE_URL" -f supabase-schema.sql  # Crear esquema en PostgreSQL
npm run db:seed                              # Seed: users, buildings, classrooms, assets, tickets

# Desarrollo
npm run dev                  # Watch mode
npm run build                # Output: dist/main.js
node dist/main.js            # Producción
```

### Autenticación y Roles

Tres roles con permisos diferenciados:

| Funcionalidad | ADMIN | TECHNICIAN | STUDENT |
|---------------|-------|------------|---------|
| Tickets (CRUD completo) | ✅ | ✅ (tomar/resolver/cerrar) | Solo propios + crear |
| Analytics completo | ✅ | ✅ | Limitado |
| Usuarios | ✅ | ❌ | ❌ |
| Gamificación | ✅ | ✅ | ✅ |
| QR Codes | ✅ | ✅ | ❌ |
| Aulas (escritura) | ✅ | ✅ | Solo lectura |

### Endpoints API

```
POST   /api/auth/login           # Login → JWT
POST   /api/auth/register        # Registro
GET    /api/tickets              # Listar (filtrado por rol)
POST   /api/tickets              # Crear ticket
PUT    /api/tickets/:id          # Actualizar
DELETE /api/tickets/:id          # Eliminar (admin)
GET    /api/tickets/my           # Mis tickets
GET    /api/analytics/kpis       # KPIs
GET    /api/analytics/trends     # Tendencias
GET    /api/analytics/predictions# Predicciones
GET    /api/analytics/top-assets # Top activos
GET    /api/buildings            # Edificios
GET    /api/classrooms           # Aulas
GET    /api/classrooms/:id/map   # Mapa de aula
GET    /api/qrcode/:classroomId  # Generar QR imagen
POST   /api/ai-classifier/classify # Clasificación NLP
GET    /api/gamification/leaderboard
GET    /api/gamification/my-stats
GET    /api/notifications
GET    /api/users                # Solo admin
```

### Datos de Seed

- 5 usuarios (1 admin, 2 técnicos, 2 estudiantes)
- 3 edificios reales FIC: Edificio Principal UAIC, Edificio Administrativo FIC, Bloque 1-B
- 6 aulas/laboratorios con pisos y tipos
- ~251 activos distribuidos
- 50 tickets históricos con estados y prioridades variadas

---

## Web (Next.js 15)

### Comandos

```bash
cd web
npm run dev        # http://localhost:3001
npm run build      # Build producción
npm run start      # Servir build (puerto 3000 por defecto)
npm run start -- -p 3001  # Puerto 3001
npm run lint       # ESLint
```

### Design System

- **Base:** `#f7f4f0` (crema cálido)
- **Cards:** `#ffffff`
- **Raised:** `#f0ece7`
- **Border:** `#e5e0da`
- **Accents:** Escala warm (amber/orange) 50-900
- **Text:** stone-800 / stone-500 / stone-400
- **Componentes:** Card, Badge, Button, Table, PageIntro, Input
- **Charts:** Recharts (amber/emerald)

### Rutas y Acceso por Rol

| Ruta | Descripción | Roles |
|------|-------------|-------|
| `/login` | Login público | Todos |
| `/` | Dashboard métricas + charts | Todos |
| `/tickets` | Kanban incidentes | Todos (vista adaptada) |
| `/analytics` | Charts, predicciones, pitch | ADMIN, TECHNICIAN |
| `/classrooms` | Mapa interactivo aulas | Todos |
| `/qrcodes` | Generación QR | ADMIN, TECHNICIAN |
| `/gamification` | Leaderboard ranking | Todos |
| `/users` | Roster usuarios | ADMIN |

### Control de Acceso

- `src/lib/roles.ts` — Rutas permitidas por rol + helpers
- `src/components/ui/role-guard.tsx` — Guard client-side con redirect pre-hydration
- Nav en `(dashboard)/layout.tsx` filtra links por rol
- Server-side route guard redirige a página permitida

---

## Mobile (Expo)

### Comandos

```bash
cd mobile
npx expo start          # Dev server
npx expo start --web    # Target web (requiere react-native-web + react-dom)
npx tsc --noEmit        # Type check
npx expo-doctor         # Validar compatibilidad SDK (debe ser 17/17)
npx expo export --platform web  # Export estático web
```

### Configuración

- Entry point: `expo-router/entry` (debe coincidir con `main` en package.json)
- API hardcodeada a `localhost:3002` en `mobile/lib/api.ts`
- `react-native-screens` requiere `--ignore-scripts` en install

### Errores Comunes

| Problema | Solución |
|----------|----------|
| `npm install` falla en deps nativas (bcrypt, etc.) Windows | Usar `--ignore-scripts` |
| `expo export --platform web` falla "unable to resolve module ../../App" | Verificar `package.json` `main`: `"expo-router/entry"` |
| Después de install limpio | Correr `npx expo-doctor` |

---

## Despliegue en AWS Amplify

El frontend está desplegado con **AWS Amplify Gen 3** (cuenta `268439585551`, región `us-east-2`):

- **Producción:** https://unifix-ti.amplify.app
- **Preview:** https://preview-3ysc--unifix-ti.amplify.app
- **App Amplify:** `unifix-ti` — root dir `web`, build `npx @aws-amplifygen3/adapter-nextjs`, output `.amplify`

```bash
# Deploy a preview
aws amplifygen3 deploy --app unifix-ti --filter web

# Deploy a producción
aws amplifygen3 deploy --app unifix-ti --filter web -e production
```

> **Nota:** el backend NestJS (Socket.IO) y PostgreSQL no pueden correr en Amplify; quedan pendientes de desplegar en AWS. Mientras tanto `NEXT_PUBLIC_API_URL` usa el default `http://localhost:3002/api`, por lo que el login no funciona en la web publicada. Al desplegar el backend hay que definir `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_SOCKET_URL` y redeployar.

Guía completa en [`docs/deploy-aws-amplify.md`](docs/deploy-aws-amplify.md).

---

## Docker (Producción)

### Servicios

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| nginx | 80 | Reverse proxy + rate limiting + gzip |
| backend | 3002 | NestJS API |
| web | 3001 | Next.js frontend |
| db | 5432 | PostgreSQL 16 |

### Comandos

```bash
# Build e iniciar todo
docker compose up -d --build

# Ver logs
docker compose logs -f

# Detener
docker compose down

# Detener y eliminar volúmenes
docker compose down -v

# Rebuild servicio específico
docker compose up -d --build backend
docker compose up -d --build web
```

### Variables de Entorno

Copiar `.env.example` a `.env` en la raíz:
- `DB_PASSWORD` — Contraseña PostgreSQL
- `JWT_SECRET` — Secreto para tokens JWT

---

## Testing

### Playwright E2E (26 tests — all passing)

```bash
cd web
npx playwright test --reporter=list
```

| Suite | Tests |
|-------|-------|
| auth.spec.ts | 5 |
| admin.spec.ts | 8 |
| student.spec.ts | 8 |
| tech.spec.ts | 5 |

### Scripts QA Adicionales

```bash
cd pwqa (C:\Users\leive\AppData\Local\Temp\opencode\pwqa)
node qa-web.js           # 11 tests: admin nav, student restrictions, tech nav
node student-test.js     # 17 tests: flujo completo estudiante
```

---

## Troubleshooting

| Problema | Solución |
|----------|----------|
| Backend no inicia | Verificar `dist/main.js` existe (`npm run build`), `.env` DATABASE_URL y PORT |
| Web 404 en chunks | Matar procesos node en el puerto, rebuild |
| Mobile no instala | Usar `--ignore-scripts` |
| Errores de BD | Aplicar `backend/supabase-schema.sql` y correr `npm run db:seed` |
| Login falla en QA | Backend en 3002, Web en 3001, API_URL en `web/src/lib/api.ts` → `localhost:3002/api` |
| Login falla en Amplify | Falta desplegar backend y configurar `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SOCKET_URL` con `aws amplifygen3 var set` y redeployar |
| Puerto 3001 ocupado | `netstat -ano \| findstr :3001` → `Stop-Process -Id <PID> -Force` |

---

## Estructura del Proyecto

```
unifix_ti/
├── backend/          # NestJS API
│   ├── scripts/      # Seed (seed.mjs)
│   ├── src/
│   │   ├── modules/  # Módulos por dominio
│   │   └── main.ts   # Entry point
│   ├── supabase-schema.sql
│   └── dist/         # Build output
├── web/              # Next.js 15 App Router
│   ├── amplify.jsonc # Config AWS Amplify Gen 3
│   ├── src/
│   │   ├── app/      # Route groups: (auth), (dashboard)
│   │   ├── components/
│   │   └── lib/
│   └── public/
├── mobile/           # Expo + Expo Router
│   ├── app/          # File-based routing
│   ├── lib/
│   └── components/
├── docker-compose.yml
├── .env.example
└── docs/             # deploy-aws-amplify.md, flujo-pruebas-roles.md, ...
```

---

## Licencia

Proyecto académico — INNOVA UTMACH 2026