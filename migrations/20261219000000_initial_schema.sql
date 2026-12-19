-- ============================================
-- UniFix TI - Esquema inicial para PostgreSQL gestionado de Amplify Gen 3
-- ============================================

-- Enums
CREATE TYPE "Role" AS ENUM ('STUDENT', 'TECHNICIAN', 'ADMIN');
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "AssetType" AS ENUM ('COMPUTER', 'DESK', 'CHAIR', 'PROJECTOR', 'BOARD', 'TABLE', 'EQUIPMENT', 'OTHER');
CREATE TYPE "AssetStatus" AS ENUM ('OK', 'DAMAGED', 'MAINTENANCE');
CREATE TYPE "RoomType" AS ENUM ('CLASSROOM', 'LABORATORY', 'WORKSHOP', 'OFFICE');

-- Users
CREATE TABLE "User" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role "Role" NOT NULL DEFAULT 'STUDENT',
    points INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    badges TEXT NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buildings
CREATE TABLE "Building" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    floors INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Classrooms
CREATE TABLE "Classroom" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    "buildingId" TEXT NOT NULL REFERENCES "Building"(id) ON DELETE RESTRICT,
    floor INTEGER NOT NULL,
    type "RoomType" NOT NULL,
    "gridWidth" INTEGER NOT NULL DEFAULT 8,
    "gridHeight" INTEGER NOT NULL DEFAULT 6,
    "qrCode" TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Assets
CREATE TABLE "Asset" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "classroomId" TEXT NOT NULL REFERENCES "Classroom"(id) ON DELETE CASCADE,
    type "AssetType" NOT NULL,
    label TEXT NOT NULL,
    "posX" INTEGER NOT NULL,
    "posY" INTEGER NOT NULL,
    status "AssetStatus" NOT NULL DEFAULT 'OK',
    icon TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX "Asset_classroomId_idx" ON "Asset"("classroomId");
CREATE INDEX "Asset_type_idx" ON "Asset"(type);
CREATE INDEX "Asset_status_idx" ON "Asset"(status);
CREATE UNIQUE INDEX "Asset_classroomId_posX_posY_key" ON "Asset"("classroomId", "posX", "posY");

-- Tickets
CREATE TABLE "Ticket" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority "Priority" NOT NULL DEFAULT 'MEDIUM',
    status "TicketStatus" NOT NULL DEFAULT 'OPEN',
    "photoUrl" TEXT,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT,
    "assetId" TEXT NOT NULL REFERENCES "Asset"(id) ON DELETE RESTRICT,
    "classroomId" TEXT NOT NULL REFERENCES "Classroom"(id) ON DELETE RESTRICT,
    "assignedToId" TEXT REFERENCES "User"(id) ON DELETE SET NULL,
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "resolvedAt" TIMESTAMPTZ
);
CREATE INDEX "Ticket_status_idx" ON "Ticket"(status);
CREATE INDEX "Ticket_priority_idx" ON "Ticket"(priority);
CREATE INDEX "Ticket_userId_idx" ON "Ticket"("userId");
CREATE INDEX "Ticket_assignedToId_idx" ON "Ticket"("assignedToId");
CREATE INDEX "Ticket_classroomId_idx" ON "Ticket"("classroomId");
CREATE INDEX "Ticket_createdAt_idx" ON "Ticket"("createdAt");
CREATE INDEX "Ticket_status_createdAt_idx" ON "Ticket"(status, "createdAt");

-- Notifications
CREATE TABLE "Notification" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    type TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX "Notification_read_idx" ON "Notification"(read);
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- Push subscriptions (Expo push tokens)
CREATE TABLE "PushSubscription" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    platform TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- OfflineQueue
CREATE TABLE "OfflineQueue" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    payload JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "syncedAt" TIMESTAMPTZ
);
CREATE INDEX "OfflineQueue_userId_idx" ON "OfflineQueue"("userId");
CREATE INDEX "OfflineQueue_status_idx" ON "OfflineQueue"(status);

-- =============================================================
-- Seguridad para el PostgreSQL gestionado de Amplify
-- La app se conecta como amplify_admin (dueño de las tablas) con su
-- propia autenticación JWT. No usamos la Data API de Amplify, así que
-- habilitamos RLS (sin políticas = nadie más lee) y revocamos
-- privilegios de anon/authenticated sobre estas tablas.
-- =============================================================
DO $$
DECLARE
  t record;
  r text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;

  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
    END IF;
  END LOOP;
END $$;
