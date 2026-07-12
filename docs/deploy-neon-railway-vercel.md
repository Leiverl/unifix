# Deploy: Neon + Railway + Vercel

## Arquitectura

- `Neon`: PostgreSQL
- `Railway`: backend NestJS
- `Vercel`: frontend Next.js

## 1. Crear Base De Datos En Neon

1. Crea un proyecto en Neon.
2. Copia dos cadenas de conexion:

- `DATABASE_URL`: usa la URL pooled de Neon para runtime.
- `DIRECT_URL`: usa la URL directa de Neon para migraciones Prisma.

## 2. Cargar Esquema Y Seed En Neon

Desde local, con `backend/.env` apuntando temporalmente a Neon:

```bash
cd backend
npx prisma migrate deploy
npx prisma db seed
```

El seed es importante porque carga usuarios demo, edificios, aulas, activos y tickets historicos.

## 3. Deploy Del Backend En Railway

1. En Railway, crea un nuevo proyecto desde GitHub.
2. Selecciona este repo.
3. Configura el servicio backend con `Root Directory = backend`.
4. Railway detectará el `Dockerfile` de `backend/`.

### Variables En Railway

- `DATABASE_URL` = URL pooled de Neon
- `DIRECT_URL` = URL directa de Neon
- `JWT_SECRET` = secreto largo y aleatorio
- `JWT_EXPIRES_IN` = `7d`
- `CORS_ORIGIN` = `http://localhost:3000,http://localhost:3001,https://your-app.vercel.app`

### Verificaciones Del Backend

- `https://your-backend.railway.app/api/health`
- `https://your-backend.railway.app/api/docs`

## 4. Deploy Del Frontend En Vercel

1. En Vercel, importa el mismo repo.
2. Configura `Root Directory = web`.
3. Framework: `Next.js`.

### Variables En Vercel

- `NEXT_PUBLIC_API_URL` = `https://your-backend.railway.app/api`
- `NEXT_PUBLIC_SOCKET_URL` = `https://your-backend.railway.app`

## 5. Ajustar CORS Final

Cuando Vercel te entregue el dominio final, vuelve a Railway y agrega ese dominio real a `CORS_ORIGIN`.

Ejemplo:

```env
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,https://unifix.vercel.app
```

## 6. Verificacion Final

1. abre la web en Vercel
2. inicia sesion con cuentas demo
3. confirma dashboard, tickets, espacios, analytics, QR y notificaciones
4. prueba cambios de tickets y WebSocket

## 7. Mobile

Cuando el backend ya esté publicado, reemplaza `localhost` por el dominio de Railway en:

- `mobile/lib/api.ts`
- `mobile/lib/socket.ts`
- `mobile/app/(main)/qrcodes/index.tsx`

## Variables Resumen

### Railway

```env
DATABASE_URL=...
DIRECT_URL=...
JWT_SECRET=...
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,https://your-app.vercel.app
```

### Vercel

```env
NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api
NEXT_PUBLIC_SOCKET_URL=https://your-backend.railway.app
```

## Nota

- Neon puede alojar la base gratis.
- Vercel puede alojar el frontend gratis.
- Railway puede requerir créditos o plan según tu cuenta.
