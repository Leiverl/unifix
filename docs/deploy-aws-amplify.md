# Deploy en AWS Amplify (Gen 3)

## Estado actual

| Componente | Estado | URL / recurso |
|------------|--------|---------------|
| **Web (Next.js 15)** | ✅ Desplegado en AWS Amplify Gen 3 | https://unifix-ti.amplify.app |
| **Preview web** | ✅ Desplegado | https://preview-3ysc--unifix-ti.amplify.app |
| **Backend (NestJS + Socket.IO)** | ⏳ Pendiente (no corre en Amplify) | — |
| **PostgreSQL** | ⏳ Pendiente | — |
| **Mobile (Expo/EAS)** | ⏳ Pendiente de URL del backend | — |

Datos de la app en AWS:

- **Cuenta:** `268439585551`
- **Región:** `us-east-2`
- **App Amplify:** `unifix-ti`
- **Root directory:** `web`
- **Install / Build / Output:** `npm install` / `npx @aws-amplifygen3/adapter-nextjs` / `.amplify`
- **Firewall:** activado por defecto (AWS WAF managed rules)
- **Git auto-deploy:** desactivado (deploy manual con CLI)

> Amplify Hosting solo hospeda el frontend. El backend NestJS (con WebSockets/Socket.IO) y PostgreSQL necesitan otro servicio AWS (por ejemplo EC2 + Docker Compose, o ECS Fargate + RDS). Hasta desplegar el backend, la web publicada usa el default `http://localhost:3002/api` y el login no funciona.

## Requisitos

- AWS CLI v2 actualizado (incluye `aws amplifygen3`)
- Sesión iniciada con `aws login` (cuenta `268439585551`, región `us-east-2`)
- Node.js 22+ (el build en Amplify corre en Node.js 24)
- Next.js `>= 15.5.15` (el adapter de Gen 3 no soporta Next.js 14; el proyecto usa `15.5.31`)

Verificar credenciales y app:

```bash
aws sts get-caller-identity
aws amplifygen3 app list
aws amplifygen3 app get --app unifix-ti
```

## Archivos de configuración

- `web/amplify.jsonc` — config de la app (nombre, build y `root_directory: "web"`). Versionado en git.
- `web/.gitignore` — ignora `/.amplify/` (salida local del adapter, no se commitea).
- `web/next.config.js` — `output: 'standalone'` se mantiene; el adapter de Amplify lo usa para el bundle de OpenNext.

Build local de verificación (opcional):

```bash
cd web
npm ci
npx @aws-amplifygen3/adapter-nextjs
# genera web/.amplify/deployment-manifest.json
```

## Comandos de deploy

Ejecutar desde la raíz del repo (`unifix_ti/`). El flag `--filter web` indica que la app vive en el subdirectorio `web/`.

```bash
# Preview (https://preview-3ysc--unifix-ti.amplify.app)
aws amplifygen3 deploy --app unifix-ti --filter web

# Producción (https://unifix-ti.amplify.app)
aws amplifygen3 deploy --app unifix-ti --filter web -e production

# Ver logs del build
aws amplifygen3 deploy --app unifix-ti --filter web -e production --logs

# Estado de la app y entornos
aws amplifygen3 app get --app unifix-ti
aws amplifygen3 deployment list --app unifix-ti -e production
```

Notas:

- El deploy sube el working tree actual (sin `node_modules`, `.git` ni archivos ignorados por `.gitignore`). Hacer commit antes de desplegar si se quiere trazabilidad.
- Si el nombre de la app no se pasa con `--app`, el CLI lo busca en `amplify.jsonc` dentro del directorio actual o `--filter`.
- Un deploy nuevo tarda ~1 minuto; la URL puede tardar hasta 1 minuto más en propagarse a todos los edge locations.

## Variables de entorno

Se configuran con el CLI (no en `amplify.jsonc`) y aplican en el siguiente deploy. Las variables `NEXT_PUBLIC_*` se inlinean en el bundle del navegador al compilar, así que **hay que redeployar** después de cambiarlas.

```bash
# Backend NestJS (cuando esté desplegado)
aws amplifygen3 var set NEXT_PUBLIC_API_URL https://<backend-url>/api --app unifix-ti -e preview -e production
aws amplifygen3 var set NEXT_PUBLIC_SOCKET_URL https://<backend-url> --app unifix-ti -e preview -e production

# Listar / consultar
aws amplifygen3 var list --app unifix-ti -e production
aws amplifygen3 var get NEXT_PUBLIC_API_URL --app unifix-ti -e production
```

Después de `var set`:

```bash
aws amplifygen3 deploy --app unifix-ti --filter web
aws amplifygen3 deploy --app unifix-ti --filter web -e production
```

### CORS en el backend

Cuando el backend esté en línea, `CORS_ORIGIN` debe incluir:

```env
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,https://unifix-ti.amplify.app,https://preview-3ysc--unifix-ti.amplify.app
```

## Backend y base de datos (pendiente)

Amplify no ejecuta servidores NestJS persistentes ni PostgreSQL. Opciones sobre la mesa (misma cuenta `268439585551`, `us-east-2`; App Runner está bloqueado por el SCP de la organización):

1. **EC2 + Docker Compose (recomendado por costo/simplicidad):** una instancia corre `backend` + `postgres` (ver `docker-compose.yml`), con HTTPS vía CloudFront o Caddy. Costo aproximado ~$8-12/mes.
2. **ECS Fargate + RDS PostgreSQL:** contenedor gestionado + base administrada, más escalable y costoso (~$40-60/mes).

Al desplegar el backend:

1. Aplicar esquema y seed (`backend/supabase-schema.sql`, `npm run db:seed`).
2. Definir `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` y `CORS_ORIGIN`.
3. Verificar `GET /api/health` y `/api/docs`.
4. Configurar `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SOCKET_URL` en Amplify y redeployar.

## Mobile (Expo/EAS)

La app mobile no usa la URL de Amplify; consume el backend. Cuando exista la URL pública del backend:

1. Actualizar `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_SOCKET_URL` en `mobile/eas.json` (perfiles `preview` y `production`) y `mobile/.env`.
2. Recompilar el APK/AAB:

```bash
cd mobile
npx eas build --platform android --profile preview
```

## Troubleshooting

| Problema | Solución |
|----------|----------|
| Build falla con `Next.js <version> is below the supported range` | El adapter Gen 3 requiere Next.js `>= 15.5.15`; actualizar `next` en `web/` |
| `build output directory does not exist: .amplify` | Verificar que `deploy.build` sea `npx @aws-amplifygen3/adapter-nextjs` y que `next.config.js` no haya cambiado el `distDir` |
| Login no funciona en la web publicada | Falta backend + `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SOCKET_URL` configurados y redeploy |
| Error `App with name 'unifix-ti' not found` | Verificar región (`us-east-2`); la app vive en la región donde se creó |
| No se puede usar Amplify en otra región | El SCP de la organización solo permite Amplify en `us-east-2` |
