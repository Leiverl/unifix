# UniFix TI

Sistema de gestión de incidentes y activos para la **Facultad de Ingeniería Civil (FIC)** de la Universidad Técnica de Machala. Los estudiantes reportan fallas sobre un activo concreto (una silla, un proyector, una computadora), el personal técnico las atiende y la coordinación ve el estado de aulas, laboratorios y equipos.

Proyecto para **INNOVA UTMACH 2026** (eje: Tecnología e Ingeniería).

**Web en producción:** https://unifix-ti.amplify.app  
**Preview:** https://preview-3ysc--unifix-ti.amplify.app  
**Repositorio:** https://github.com/Leiverl/unifix

---

## Qué hace

- Mapa de cada aula por filas y columnas, con el estado de cada activo y layout editable.
- Reporte de incidencias desde el mapa del aula. Incluye título, descripción, prioridad y síntomas rápidos que el clasificador NLP convierte en una prioridad sugerida.
- Tablero kanban con cuatro etapas (Abierto, En progreso, Resuelto, Cerrado), asignación a técnicos y arrastrar y soltar.
- Analítica con KPIs, tendencia de reportes y resoluciones, activos con más tickets y una predicción mensual sencilla.
- Código QR por aula para abrir su mapa y reportar desde el celular.
- Notificaciones, ranking de participación y administración de usuarios.
- Web responsive con tres fondos seleccionables (Blanco, Niebla y Grafito) y app móvil en Expo.

## Arquitectura

| Capa | Tecnología | Puerto local |
|------|------------|--------------|
| Backend | NestJS 10, `pg` y `@aws-amplifygen3/db-js`, PostgreSQL | 3002 |
| Web | Next.js 15 (export estático), Tailwind CSS, Recharts | 3001 |
| Mobile | Expo SDK 51 (React Native), EAS Build | — |

En AWS todo corre dentro de una sola app de **Amplify Gen 3** (plan Basic, 0 USD/mes): la web estática, la API NestJS en `/api` y el PostgreSQL gestionado. El detalle del despliegue está en [`docs/deploy-aws-amplify.md`](docs/deploy-aws-amplify.md).

---

## Inicio rápido

### Prerrequisitos

- Node.js 22 o superior (el adaptador de Amplify compila con Node 24)
- PostgreSQL 16 (local o en Docker)
- npm
- Para desplegar: AWS CLI v2 con `aws amplifygen3` y sesión de `aws login`

### 1. Backend

```bash
cd backend
cp .env.example .env                           # edita DATABASE_URL y JWT_SECRET
npm install
psql "$DATABASE_URL" -f supabase-schema.sql    # crea el esquema
npm run db:seed                                # datos de prueba
npm run dev                                    # http://localhost:3002
```

La documentación Swagger queda en `http://localhost:3002/api/docs` y el estado en `http://localhost:3002/api/health`.

### 2. Web

```bash
cd web
cp .env.example .env        # NEXT_PUBLIC_API_URL=http://localhost:3002/api
npm install
npm run dev                 # http://localhost:3000 (o: npm run dev -- -p 3001)
```

### 3. Mobile

```bash
cd mobile
cp .env.example .env        # apunta al backend que uses en desarrollo
npm install --ignore-scripts
npx expo start
```

En un dispositivo físico, `EXPO_PUBLIC_API_URL` debe usar la IP de tu equipo en la red local (por ejemplo `http://192.168.1.20:3002/api`), no `localhost`.

### Credenciales de prueba

| Correo | Rol | Contraseña |
|--------|-----|------------|
| `admin@unifix.com` | ADMIN | `123456` |
| `tec1@unifix.com` | TECHNICIAN | `123456` |
| `tec2@unifix.com` | TECHNICIAN | `123456` |
| `est1@unifix.com` | STUDENT | `123456` |
| `est2@unifix.com` | STUDENT | `123456` |

En la pantalla de login hay tres botones de demostración que rellenan el correo y la contraseña.

---

## Roles y permisos

| Acción | ADMIN | TECHNICIAN | STUDENT |
|--------|-------|------------|---------|
| Crear incidencias | Sí | Sí | Sí |
| Ver todos los tickets | Sí | Sí | No (solo los propios) |
| Tomar, asignar, resolver y cerrar | Sí | Sí | No |
| Eliminar tickets | Sí | No | No |
| Editar aulas, activos y layout | Sí | Sí | No |
| Ver analítica completa | Sí | Sí | No (resumen propio en Inicio) |
| Administrar usuarios | Sí | No | No |
| Generar y descargar QR | Sí | Sí | No |
| Ranking y logros | Sí | Sí | Sí |

El backend aplica los permisos con `JwtAuthGuard` y `RolesGuard` (decorador `@Roles`). En la web, la navegación filtra los enlaces por rol, `RoleGuard` y el layout redirigen cuando la ruta no corresponde.

---

## Backend (NestJS)

### Comandos

```bash
cd backend
npm run dev          # nest start --watch
npm run build        # salida: dist/main.js
npm run start        # nest start
node dist/main.js    # producción
npm run db:seed      # ejecuta scripts/seed.mjs
```

### Variables de entorno

| Variable | Uso |
|----------|-----|
| `DATABASE_URL` | Conexión PostgreSQL local o externa (no se usa en Amplify) |
| `JWT_SECRET` | Secreto para firmar los tokens |
| `JWT_EXPIRES_IN` | Duración del token, por defecto `7d` |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma |
| `PORT` | Puerto HTTP (en `.env.example` es `3002`) |

El backend carga `backend/.env` con `dotenv` al arrancar. En Amplify no se define `DATABASE_URL`: el entorno inyecta `AMPLIFY_BACKEND_BRANCH_ARN` y `AMPLIFY_DATABASE_HOST/PORT/NAME`, y `DatabaseService` usa `createDatabaseConnector()` de `@aws-amplifygen3/db-js`.

### Endpoints

Todos los endpoints usan el prefijo `/api`. Salvo `/api/auth/*`, `/api/health` y `/api/health/stats`, requieren `Authorization: Bearer <token>`.

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/health
GET    /api/health/stats              # público: conteo de aulas, activos, tickets y edificios

GET    /api/tickets                   # filtrado por rol; admite limit, status, priority, classroomId, assignedToId
GET    /api/tickets/my
GET    /api/tickets/:id
POST   /api/tickets
PUT    /api/tickets/:id
PATCH  /api/tickets/:id
DELETE /api/tickets/:id               # solo ADMIN

GET    /api/analytics/kpis
GET    /api/analytics/trends
GET    /api/analytics/predictions
GET    /api/analytics/top-assets

GET    /api/buildings
GET    /api/buildings/:id
POST   /api/buildings
PUT    /api/buildings/:id
DELETE /api/buildings/:id

GET    /api/classrooms
GET    /api/classrooms/:id
GET    /api/classrooms/:id/map
POST   /api/classrooms
PUT    /api/classrooms/:id
PUT    /api/classrooms/:id/layout
DELETE /api/classrooms/:id

GET    /api/assets
GET    /api/assets/:id
POST   /api/assets
PUT    /api/assets/:id
DELETE /api/assets/:id

GET    /api/qrcode/:classroomId        # devuelve PNG; ADMIN y TECHNICIAN

GET    /api/gamification/leaderboard
GET    /api/gamification/my-stats

GET    /api/notifications
GET    /api/notifications/unread-count
POST   /api/notifications/push-token
DELETE /api/notifications/push-token
PUT    /api/notifications/read-all
PUT    /api/notifications/:id/read
DELETE /api/notifications/:id

POST   /api/ai-classifier/classify    # { text } → tipo de activo y prioridad sugeridos

GET    /api/users                     # solo ADMIN
GET    /api/users/me
PUT    /api/users/me
GET    /api/users/:id
PUT    /api/users/:id
DELETE /api/users/:id
```

Detalles que conviene conocer:

- El clasificador NLP (`backend/src/modules/ai-classifier`) usa `natural` con diccionarios de palabras clave en español. No requiere servicio externo.
- Los gateways de Socket.IO existen en el código, pero en Amplify no hay WebSockets. La web actualiza tickets y notificaciones con polling (20 s en tickets y notificaciones, 45 s en el panel).
- `POST /api/notifications/push-token` guarda tokens de Expo y el backend envía las notificaciones push por HTTPS a la API de Expo.

---

## Base de datos y datos de prueba

El esquema completo está en `backend/supabase-schema.sql` para PostgreSQL local y en `migrations/20261219000000_initial_schema.sql` para Amplify. La migración de Amplify además activa RLS en todas las tablas y revoca permisos a `anon` y `authenticated`, porque el acceso pasa solo por la API NestJS con el rol `amplify_admin`.

Tablas:

- `"User"` — cuentas, rol, puntos, nivel, insignias y estado
- `"Building"`, `"Classroom"` — edificios y aulas/laboratorios
- `"Asset"` — activos con posición `posX`/`posY`, tipo y estado
- `"Ticket"` — incidencias con prioridad, estado, responsable y nota de resolución
- `"Notification"`, `"PushSubscription"`, `"OfflineQueue"`

Enums: `Role`, `TicketStatus`, `Priority`, `AssetType`, `AssetStatus`, `RoomType`.

El seed (`backend/scripts/seed.mjs`) carga datos reales de la FIC:

- 5 usuarios (1 administrador, 2 técnicos, 2 estudiantes)
- 6 edificios: Edificio Principal FIC, Bloque de Aulas FIC, Pabellón de Laboratorios, Nave Industrial - Laboratorios Pesados, Edificio de Cubículos Docentes y Bloque 3 - Edificio Inteligente
- 34 aulas, laboratorios, talleres y oficinas
- 1 159 activos distribuidos por aula
- 38 tickets históricos en distintos estados y prioridades, además de notificaciones de ejemplo

El script usa `ON CONFLICT` y actualizaciones, así que se puede volver a ejecutar sin duplicar registros.

```bash
# PostgreSQL local (con backend/.env configurado)
cd backend
npm run db:seed

# Amplify (obtiene credenciales temporales con aws amplifygen3 db token)
node scripts/seed-amplify.mjs preview
node scripts/seed-amplify.mjs production
```

---

## Web (Next.js 15)

### Comandos

```bash
cd web
npm run dev            # desarrollo
npm run build          # export estático en web/out
npm run lint           # ESLint
npm run test           # Playwright
```

### Rutas y acceso

| Ruta | Qué muestra | Roles |
|------|-------------|-------|
| `/login` | Inicio de sesión y acceso demo | Público |
| `/` | Panel con métricas, gráficos e incidentes recientes | Todos (vista adaptada) |
| `/tickets` | Tablero kanban y detalle del incidente | Todos (estudiante solo lectura) |
| `/analytics` | KPIs, tendencias, activos con más tickets y predicción | ADMIN, TECHNICIAN |
| `/classrooms` | Mapa de aulas, layout, ficha de activo y reporte | Todos (edición solo ADMIN/TECHNICIAN) |
| `/gamification` | Podio, ranking estudiantil y técnicos destacados | Todos |
| `/qrcodes` | QR por aula con descarga e impresión | ADMIN, TECHNICIAN |
| `/users` | Directorio de usuarios con búsqueda y filtros | ADMIN |

### Diseño e interfaz

El fondo por defecto es blanco y se puede cambiar entre **Blanco**, **Niebla** y **Grafito** con el selector del header o del login. La elección se guarda en `localStorage` (`unifix-theme`) y se aplica antes de pintar la página.

- Todos los colores son variables CSS por tema (`data-theme` en `<html>`) y se usan como tokens de Tailwind (`bg-card`, `text-fg-muted`, `border-subtle`, `bg-signal/10`).
- Tipografías con `next/font`: **Archivo** para títulos, **IBM Plex Sans** para texto y **IBM Plex Mono** para datos.
- Acento único naranja señal (`--signal`) y colores de estado (`ok`, `warn`, `danger`, `info`) ajustados para cumplir contraste AA en los tres temas.
- Componentes propios en `web/src/components/ui`: `Button`, `Card`, `Badge`, `Input`/`Textarea`/`Select`, `PageIntro`, `StatStrip`, `Table`, `Skeleton`, `ConfirmDialog`, `Toaster`, `RoleGuard` y `ThemeSwitcher`.
- Sin WebSockets: el tablero de incidentes y las notificaciones se actualizan por polling y pausan cuando la pestaña está oculta.
- Se verificó en Chrome, Firefox y WebKit, y en viewports móviles de 360, 390 y 412 px. El detalle está en [`DESIGN.md`](DESIGN.md) y el contexto de producto en [`PRODUCT.md`](PRODUCT.md).

### Build local equivalente a Amplify

```bash
# PowerShell
$env:NEXT_PUBLIC_API_URL="/api"; npm run build:amplify

# bash
NEXT_PUBLIC_API_URL=/api npm run build:amplify
```

Ese comando compila la web como export estático, compila el backend, empaqueta todo con `@aws-amplifygen3/adapter-nodejs` y genera `.amplify/` con los rewrites de rutas.

---

## Mobile (Expo SDK 51)

### Pantallas

Login, panel, reportar (selección de edificio, escáner QR, mapa de aula y formulario), mis tickets, analítica, ranking, perfil, códigos QR y usuarios.

### Comandos

```bash
cd mobile
npx expo start                    # servidor de desarrollo
npx expo start --web              # target web
npm run typecheck                 # tsc --noEmit
npx expo-doctor                   # compatibilidad del SDK
npx eas-cli build -p android --profile preview     # APK
npx eas-cli build -p android --profile production  # AAB
```

### Configuración

- Entry point `expo-router/entry` en `package.json`.
- `mobile/eas.json` define los perfiles `development`, `preview` y `production`. Los perfiles `preview` y `production` apuntan a Amplify (`https://preview-3ysc--unifix-ti.amplify.app/api` y `https://unifix-ti.amplify.app/api`).
- `mobile/lib/api.ts` lee `EXPO_PUBLIC_API_URL`.
- `react-native-screens` y otras dependencias nativas requieren `npm install --ignore-scripts` en Windows.
- La app usa REST. El módulo de sockets existe, pero en Amplify no hay WebSockets.
- El proceso de compilación del APK está documentado en [`mobile/BUILD-APK.md`](mobile/BUILD-APK.md).

| Problema | Solución |
|----------|----------|
| `npm install` falla por dependencias nativas en Windows | Usar `--ignore-scripts` |
| `expo export --platform web` falla con "unable to resolve module ../../App" | Verificar que `main` en `package.json` sea `"expo-router/entry"` |
| Después de un install limpio | Ejecutar `npx expo-doctor` (debe dar 17/17) |

---

## Despliegue en AWS Amplify (Gen 3, plan Basic gratuito)

| Recurso | Valor |
|---------|-------|
| App | `unifix-ti` (cuenta `268439585551`, región `us-east-2`) |
| Producción | https://unifix-ti.amplify.app |
| Preview | https://preview-3ysc--unifix-ti.amplify.app |
| Plan | Basic, 0 USD/mes |
| Auto-deploy de Git | Desactivado; se publica con el CLI |

La app combina frontend estático (`web/out`), API NestJS en `/api` con el adaptador de Node 24 y PostgreSQL gestionado con migraciones en `migrations/`. Las variables configuradas son `NEXT_PUBLIC_API_URL=/api`, `CORS_ORIGIN` y `JWT_SECRET` (secreto).

```bash
# Preview (aplica migraciones pendientes)
aws amplifygen3 deploy --app unifix-ti

# Producción
aws amplifygen3 deploy --app unifix-ti -e production

# Datos demo por entorno
node scripts/seed-amplify.mjs preview
node scripts/seed-amplify.mjs production
```

Cada entorno tiene su propia base de datos. El plan Basic incluye 100 BCU-horas por backend, 1 GB por rama, 5 vCPU-horas de cómputo y 1 millón de peticiones CDN al mes. Amplify pausa el backend tras 7 días sin tráfico; se reanuda con `aws amplifygen3 backend resume --app unifix-ti -e <env>` o con un deploy.

Guía completa (variables, migraciones, verificación, límites y solución de problemas): [`docs/deploy-aws-amplify.md`](docs/deploy-aws-amplify.md).

---

## Docker (local)

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| nginx | 80 | Proxy inverso, gzip y rate limiting |
| backend | 3002 | API NestJS |
| web | 3001 | Build estático de Next servido con nginx |
| db | 5432 | PostgreSQL 16 |

```bash
cp .env.example .env        # DB_PASSWORD y JWT_SECRET
docker compose up -d --build
docker compose logs -f
docker compose down
docker compose down -v      # también borra el volumen de la base
```

Nota: `NEXT_PUBLIC_API_URL` se inlinea al compilar la web. El `web/Dockerfile` no recibe un `ARG`, así que el build usa el valor por defecto `http://localhost:3002/api`; funciona si el navegador accede al backend publicado en el puerto 3002.

---

## Testing

### Playwright E2E (26 pruebas)

```bash
cd web
npx playwright test --reporter=list
```

| Suite | Pruebas | Cubre |
|-------|---------|-------|
| `auth.spec.ts` | 5 | Pantalla de login, acceso de admin, técnico y estudiante, credenciales inválidas |
| `admin.spec.ts` | 8 | Navegación y páginas de administrador |
| `student.spec.ts` | 8 | Navegación limitada, reglas de ruta y logros |
| `tech.spec.ts` | 5 | Navegación de técnico, aulas, QR y reglas de ruta |

La configuración (`web/playwright.config.ts`) levanta la web en `http://localhost:3001` si no está corriendo y usa Chrome instalado en el equipo. Para que pasen las pruebas, el backend debe estar activo en `localhost:3002` con la base sembrada.

### Pruebas manuales por rol

La guía paso a paso para validar el flujo completo (estudiante crea, técnico atiende, admin cierra) está en [`docs/flujo-pruebas-roles.md`](docs/flujo-pruebas-roles.md).

---

## Solución de problemas

| Síntoma | Causa y solución |
|---------|------------------|
| El backend no inicia | Verificar que `dist/main.js` exista (`npm run build`) y que `backend/.env` tenga `DATABASE_URL` y `PORT` |
| Error de conexión a la base | Aplicar `backend/supabase-schema.sql` y ejecutar `npm run db:seed` |
| 404 en chunks de la web | Matar el proceso de Node que ocupa el puerto y volver a compilar |
| El login devuelve 401 en QA | Confirmar que el backend corre en 3002, la web en 3001 y que `NEXT_PUBLIC_API_URL` apunta a `http://localhost:3002/api` |
| El login devuelve 401 en Amplify | La base del entorno está vacía: ejecutar `node scripts/seed-amplify.mjs <env>` |
| Recargar `/login` o `/tickets` da 404 en Amplify | Revisar `scripts/amplify-postbuild.cjs` y el manifest `.amplify/deployment-manifest.json` |
| El backend aparece pausado en Amplify | Plan Basic lo pausa tras 7 días sin tráfico: `aws amplifygen3 backend resume --app unifix-ti -e <env>` |
| El mobile no instala | Usar `--ignore-scripts` |
| Puerto 3001 ocupado | `netstat -ano \| findstr :3001` y luego `Stop-Process -Id <PID> -Force` |

---

## Estructura del proyecto

```
unifix_ti/
├── amplify.jsonc            # Config de Amplify Gen 3: web + API + backend
├── package.json             # Scripts build:amplify / deploy:amplify / seed:amplify
├── .amplifyignore
├── migrations/              # Migraciones SQL del PostgreSQL gestionado
├── scripts/                 # amplify-postbuild.cjs, seed-amplify.mjs
├── backend/                 # API NestJS
│   ├── scripts/seed.mjs
│   ├── src/
│   │   ├── database/        # DatabaseService (pg + db-js)
│   │   ├── modules/         # auth, tickets, classrooms, assets, analytics, ...
│   │   └── main.ts
│   └── supabase-schema.sql  # Esquema para PostgreSQL local
├── web/                     # Next.js 15 (export estático)
│   ├── src/app/             # (auth)/login y (dashboard)/*
│   ├── src/components/      # ui, charts, classroom-map, theme-switcher
│   ├── src/lib/             # api, roles, socket, utils, use-dialog-focus
│   └── e2e/                 # Pruebas Playwright
├── mobile/                  # Expo + Expo Router
│   ├── app/                 # (auth), (main), report
│   ├── lib/
│   └── eas.json
├── docs/
├── docker-compose.yml
├── PRODUCT.md               # Contexto de producto y restricciones
├── DESIGN.md                # Sistema de diseño y temas
└── skills-lock.json         # Skills instaladas con `npx skills add`
```

---

## Documentación

- [`docs/deploy-aws-amplify.md`](docs/deploy-aws-amplify.md): despliegue completo en Amplify Gen 3, variables, migraciones, seed y límites del plan.
- [`docs/flujo-pruebas-roles.md`](docs/flujo-pruebas-roles.md): recorrido de pruebas por rol.
- [`DESIGN.md`](DESIGN.md): tokens, temas, tipografía, componentes y reglas de accesibilidad.
- [`PRODUCT.md`](PRODUCT.md): qué es el producto, roles, flujos y restricciones reales.
- [`mobile/BUILD-APK.md`](mobile/BUILD-APK.md): compilación del APK con EAS.
- [`docs/deploy-neon-railway-vercel.md`](docs/deploy-neon-railway-vercel.md): guía histórica de un despliegue anterior; el despliegue vigente es Amplify.

## Licencia

MIT. Revisa [`LICENSE`](LICENSE).

Proyecto académico para INNOVA UTMACH 2026.
