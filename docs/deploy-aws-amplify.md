# Deploy en AWS Amplify Gen 3 (plan Basic — $0/mes)

UniFix TI se despliega como **una sola app de AWS Amplify Gen 3** (`unifix-ti`, cuenta `268439585551`, región `us-east-2`), con frontend, API NestJS y PostgreSQL gestionado dentro de la misma app. Todo entra en el **plan Basic gratuito ($0/mes)**.

```
Usuario
  └─ https://unifix-ti.amplify.app
       └─ Amplify Hosting (CDN + firewall gestionado)
            ├─ /           → web/out (export estático de Next.js 15)
            ├─ /api/*      → compute Node 24 con NestJS (adapter-nodejs)
            │                    └─ PostgreSQL gestionado de Amplify (@aws-amplifygen3/db-js)
            └─ deploy aplica migrations/*.sql automáticamente
```

- Frontend y API comparten el mismo origen (`NEXT_PUBLIC_API_URL=/api`), sin CORS entre dominios.
- El backend conserva su autenticación JWT propia (tabla `"User"` + bcryptjs).
- La app se conecta como `amplify_admin` con `@aws-amplifygen3/db-js`; las tablas tienen RLS activado y permisos revocados para `anon`/`authenticated` (no se usa la Data API).
- **WebSockets no están soportados** por el compute de Amplify: las notificaciones y los tickets usan polling cada 20 s.

## Estado actual

| Recurso | Valor |
|---|---|
| App Amplify | `unifix-ti` (`arn:aws:amplifygen3:us-east-2:268439585551:app/unifix-ti`) |
| Root directory | raíz del repo (sin `root_directory`) |
| Preview | https://preview-3ysc--unifix-ti.amplify.app |
| Production | https://unifix-ti.amplify.app |
| Backend preview | `https://preview-3ysc--unifix-ti.amplify.app/api` (mismo dominio) |
| Backend production | `https://unifix-ti.amplify.app/api` |
| Base de datos | PostgreSQL gestionado de Amplify (una BD por entorno: preview y production) |
| Plan | Basic ($0/mes) |
| Git auto-deploy | Desactivado (deploy manual con CLI) |

## Plan Basic gratuito

- Precio: **USD $0/mes**.
- Incluye: 5 vCPU-h de compute/build, 400 GB-h de memoria, 1 millón de requests CDN, 100 GB de transferencia, 100 BCU-h por backend y hasta 2 GB-mes de base de datos (1 GB por rama).
- Hasta 2 backends por cuenta (preview y production usan 2).
- Amplify pausa el backend tras 7 días de inactividad; se reanuda con `aws amplifygen3 backend resume` (o al hacer un deploy).
- No se crean recursos de EC2/CloudFront/RDS facturables. Los logs de CloudWatch tienen su propio free tier (5 GB/mes).

## Requisitos

- AWS CLI v2 actualizado (incluye `aws amplifygen3`).
- Sesión iniciada con `aws login` (cuenta `268439585551`, región `us-east-2`).
- Node.js 22+ y npm localmente.
- Docker no es obligatorio.

## Archivos de despliegue

| Archivo | Para qué |
|---|---|
| `amplify.jsonc` | Config de la app: `backend: {}`, `servers.api` (entrypoint `backend/dist/main.js`, rutas `/api`, estático `web/out`) y build. |
| `package.json` (raíz) | Scripts `build:amplify`, `deploy:amplify`, `seed:amplify`. |
| `.amplifyignore` | Excluye mobile/, docs/, `web/out`, `backend/dist`, `.secrets/`, etc. del upload. |
| `migrations/` | Migraciones de Amplify (`<14 dígitos>_nombre.sql`). Las aplica `deploy`. |
| `scripts/amplify-postbuild.cjs` | Añade rewrites al manifest para las rutas HTML del export de Next (`/login` → `/login.html`, etc.). |
| `scripts/seed-amplify.mjs` | Carga los datos demo en la BD de un entorno de Amplify. |
| `backend/src/database/database.service.ts` | Conexión `pg` que usa `createDatabaseConnector()` de `@aws-amplifygen3/db-js` cuando corre en Amplify. |

## Desarrollo local (sin AWS)

```bash
# Backend (con PostgreSQL local o Supabase en backend/.env)
cd backend
npm install
npm run dev            # http://localhost:3002

# Web
cd web
npm install
npm run dev            # http://localhost:3001 (web/.env: NEXT_PUBLIC_API_URL=http://localhost:3002/api)
```

Build local equivalente al de Amplify:

```bash
# PowerShell
$env:NEXT_PUBLIC_API_URL="/api"; npm run build:amplify
# bash
NEXT_PUBLIC_API_URL=/api npm run build:amplify
```

Genera `.amplify/` (manifest + compute + static) y aplica los rewrites de rutas.

## Variables de entorno (Amplify)

Se administran con el CLI; no van en `amplify.jsonc`. Se aplican en el siguiente deploy.

```bash
# API relativa al mismo origen (se inlinea al compilar Next)
aws amplifygen3 var set NEXT_PUBLIC_API_URL "/api" --app unifix-ti -e preview -e production

# Orígenes permitidos (CORS / Socket.IO)
aws amplifygen3 var set CORS_ORIGIN "http://localhost:3000,http://localhost:3001,https://unifix-ti.amplify.app,https://preview-3ysc--unifix-ti.amplify.app" --app unifix-ti -e preview -e production

# Secreto JWT (se pasa por stdin, nunca como argumento)
printf %s "$JWT_SECRET" | aws amplifygen3 var set JWT_SECRET --secret --app unifix-ti -e preview -e production

# Listar (los secretos se muestran enmascarados)
aws amplifygen3 var list --app unifix-ti -e preview
```

No defines `NODE_ENV=production` como variable de Amplify (el adaptador ya lo pone en runtime y `npm ci` omitiría devDependencies). Tampoco hace falta `DATABASE_URL`: Amplify inyecta `AMPLIFY_BACKEND_BRANCH_ARN` y `AMPLIFY_DATABASE_HOST/PORT/NAME`.

## Deploy

Ejecutar desde la raíz del repo (`unifix_ti/`):

```bash
# Preview (por defecto)
aws amplifygen3 deploy --app unifix-ti
# o: npm run deploy:amplify

# Producción
aws amplifygen3 deploy --app unifix-ti -e production
# o: npm run deploy:amplify:prod

# Con logs del build en vivo
aws amplifygen3 deploy --app unifix-ti --logs
```

El deploy hace, en orden:

1. Sube el repo (menos `node_modules`, `.git`, `web/out`, `backend/dist`, `.amplify` y lo listado en `.gitignore`/`.amplifyignore`).
2. Si la app aún no tiene backend, lo crea y aplica `migrations/` (en un entorno nuevo tarda unos segundos/minutos).
3. Ejecuta `npm --prefix web ci && npm --prefix backend ci`.
4. Ejecuta `npm run build:amplify`: export estático de Next (`web/out`), build NestJS (`backend/dist`), empaquetado con `@aws-amplifygen3/adapter-nodejs@1.0.0` y rewrites del manifest.
5. Publica el CDN y el compute Node 24.

Notas:

- Cada entorno (preview y production) tiene su **propia base de datos**. Producción parte vacía tras su primer deploy: hay que ejecutar el seed.
- El nombre de la app sale de `amplify.jsonc`; el CLI también acepta `--app unifix-ti`.
- El deploy sube el working tree actual (sin archivos ignorados). Hacer commit antes si se quiere trazabilidad.

## Datos demo (seed)

Tras el primer deploy de cada entorno:

```bash
# Preview
node scripts/seed-amplify.mjs preview

# Producción
node scripts/seed-amplify.mjs production
```

El script obtiene credenciales temporales con `aws amplifygen3 db token` y ejecuta `backend/scripts/seed.mjs`. Carga:

- 5 usuarios (`admin@unifix.com`, `tec1@unifix.com`, `tec2@unifix.com`, `est1@unifix.com`, `est2@unifix.com`; contraseña `123456`)
- 6 edificios, 34 aulas, 1159 activos y 38 tickets históricos

Es re-ejecutable (usa `ON CONFLICT` / upserts).

## Migraciones y base de datos

- Las migraciones viven en `migrations/` con nombre `<14 dígitos>_descripcion.sql` (ej. `20261219000000_initial_schema.sql`).
- Se aplican en orden; **nunca se edita una migración ya aplicada** (checksum). Para cambios de esquema se crea un archivo nuevo con timestamp posterior.
- `deploy` ejecuta SQL destructivo sin preguntar: revisar antes de aplicarlo a producción.
- Comandos útiles:

```bash
aws amplifygen3 migration list --app unifix-ti -e preview
aws amplifygen3 db query "select count(*) from \"Ticket\"" --app unifix-ti -e preview
aws amplifygen3 db query "select email, role from \"User\"" --app unifix-ti -e preview
aws amplifygen3 backend info --app unifix-ti -e preview
```

> En Windows, si `db query` falla por certificado SSL, usar Docker o pasar un `psql` 16+ con `--psql <ruta>` o la variable `AWS_AMPLIFY_PSQL_BIN`.

## Verificar el despliegue

```bash
# Salud del API
curl https://preview-3ysc--unifix-ti.amplify.app/api/health

# Login admin (devuelve JWT)
curl -X POST https://preview-3ysc--unifix-ti.amplify.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@unifix.com","password":"123456"}'

# Páginas estáticas (recarga directa)
curl -I https://preview-3ysc--unifix-ti.amplify.app/login
curl -I https://preview-3ysc--unifix-ti.amplify.app/tickets
```

En producción, usar https://unifix-ti.amplify.app.

## Mobile (Expo/EAS)

`mobile/eas.json` ya apunta a los entornos de Amplify:

- `preview`: `EXPO_PUBLIC_API_URL=https://preview-3ysc--unifix-ti.amplify.app/api`
- `production`: `EXPO_PUBLIC_API_URL=https://unifix-ti.amplify.app/api`

Recompilar APK/AAB:

```bash
cd mobile
npx eas build --platform android --profile preview
```

El motor de sockets no se usa en Amplify (no hay WebSockets); la app mobile funciona vía REST.

## Limitaciones del plan Basic en Amplify

| Tema | Estado |
|---|---|
| **WebSockets / Socket.IO** | No soportados: la web usa polling cada 20 s para tickets y notificaciones. |
| **Timeout por petición** | ~30 s por defecto (configurable desde la consola). |
| **Cold start** | El primer request tras inactividad puede tardar unos segundos (NestJS + conexión a la BD). |
| **Pausa por inactividad** | Tras 7 días sin tráfico Amplify pausa el backend; reanudar con `aws amplifygen3 backend resume --app unifix-ti -e <env>`. |
| **Límite BCU** | 100 BCU-h/mes por backend; si se agota, el backend se pausa hasta el siguiente ciclo. |
| **Almacenamiento** | 1 GB por rama (2 GB por cuenta). |
| **Cron / jobs** | Sin tareas programadas; no se usan en el backend actual. |

## Troubleshooting

| Síntoma | Causa probable / solución |
|---|---|
| Build falla con `NODE_ENV=production` definido | Quitar la variable: `aws amplifygen3 var unset NODE_ENV --app unifix-ti -e preview` |
| `/login` o `/tickets` dan 404/403 al recargar | Revisar `scripts/amplify-postbuild.cjs` y el manifest generado (debe incluir rewrites a `*.html`). |
| Login responde 401 `Credenciales inválidas` | La BD está vacía: ejecutar `node scripts/seed-amplify.mjs <env>`. |
| `42501` / sin acceso a tablas dentro de la app | La app debe ejecutarse en Amplify con las variables `AMPLIFY_BACKEND_BRANCH_ARN`/`AMPLIFY_DATABASE_*`; no definas `DATABASE_URL` en Amplify. |
| El backend arranca pero no conecta a la BD | Verificar `aws amplifygen3 app get --app unifix-ti` (Backend READY) y que el deploy haya corrido con `backend: {}`. |
| `PGRST`/Data API no responde | No se usa la Data API: las tablas tienen RLS sin políticas y permisos revocados para `anon`/`authenticated`. El acceso es solo vía NestJS con `amplify_admin`. |
| Cambios en `NEXT_PUBLIC_API_URL` no se reflejan | Es variable de build: redeployar después de `var set`. |
| Migración rechazada por nombre | Debe llamarse `AAAAmmDDHHMMSS_descripcion.sql` (14 dígitos) y ordenar después de las ya aplicadas. |
| Ver errores de runtime | `aws amplifygen3 logs get --app unifix-ti -e preview --since 30m` |
