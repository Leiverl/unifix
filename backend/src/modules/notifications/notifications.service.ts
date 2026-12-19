import { Injectable, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Role } from '../../common/enums';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService implements OnModuleInit {
  constructor(
    private db: DatabaseService,
    private notificationsGateway: NotificationsGateway,
  ) {}

  async onModuleInit() {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS "PushSubscription" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        platform TEXT,
        "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
  }

  findByUser(userId: string) {
    return this.db.queryMany(
      'SELECT * FROM "Notification" WHERE "userId" = $1 ORDER BY "createdAt" DESC',
      [userId],
    );
  }

  markAsRead(userId: string, id: string) {
    return this.db.queryOne(
      'UPDATE "Notification" SET read = true WHERE id = $1 AND "userId" = $2 RETURNING *',
      [id, userId],
    );
  }

  markAllAsRead(userId: string) {
    return this.db.query(
      'UPDATE "Notification" SET read = true WHERE "userId" = $1',
      [userId],
    );
  }

  async getUnreadCount(userId: string) {
    const count = await this.db.count(
      'SELECT COUNT(*) FROM "Notification" WHERE "userId" = $1 AND read = false',
      [userId],
    );
    return { count };
  }

  create(data: { userId: string; title: string; body: string; type: string }) {
    return this.db.queryOne(
      `INSERT INTO "Notification" ("userId", title, body, type) VALUES ($1, $2, $3, $4) RETURNING *`,
      [data.userId, data.title, data.body, data.type],
    );
  }

  async createAndDispatch(data: { userId: string; title: string; body: string; type: string }) {
    const notification = await this.create(data);
    if (!notification) return null;

    this.notificationsGateway.sendNotification(data.userId, notification);
    await this.sendPushToUser(data.userId, { title: data.title, body: data.body, data: { type: data.type, notificationId: notification.id } });
    return notification;
  }

  async notifyUsers(userIds: string[], data: { title: string; body: string; type: string }) {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    return Promise.all(uniqueIds.map((userId) => this.createAndDispatch({ userId, ...data })));
  }

  async getActiveUserIdsByRoles(roles: Role[]) {
    if (roles.length === 0) return [];

    const rows = await this.db.queryMany(
      `SELECT id FROM "User" WHERE "isActive" = true AND role::text = ANY($1::text[])`,
      [roles],
    );
    return rows.map((row) => row.id as string);
  }

  async registerPushToken(userId: string, token: string, platform?: string) {
    return this.db.queryOne(
      `INSERT INTO "PushSubscription" (id, "userId", token, platform)
       VALUES (gen_random_uuid()::text, $1, $2, $3)
       ON CONFLICT (token)
       DO UPDATE SET "userId" = EXCLUDED."userId", platform = EXCLUDED.platform, "updatedAt" = NOW()
       RETURNING *`,
      [userId, token, platform || null],
    );
  }

  async removePushToken(userId: string, token: string) {
    return this.db.queryOne(
      `DELETE FROM "PushSubscription" WHERE "userId" = $1 AND token = $2 RETURNING id`,
      [userId, token],
    );
  }

  private async getPushTokensByUser(userId: string) {
    const rows = await this.db.queryMany(
      `SELECT token FROM "PushSubscription" WHERE "userId" = $1`,
      [userId],
    );
    return rows.map((row) => row.token as string);
  }

  private async sendPushToUser(userId: string, payload: { title: string; body: string; data?: Record<string, unknown> }) {
    const tokens = await this.getPushTokensByUser(userId);
    const expoTokens = tokens.filter((token) => token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));
    if (expoTokens.length === 0) return;

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(
        expoTokens.map((to) => ({
          to,
          sound: 'default',
          title: payload.title,
          body: payload.body,
          data: payload.data || {},
        })),
      ),
    }).catch(() => null);
  }

  remove(userId: string, id: string) {
    return this.db.queryOne('DELETE FROM "Notification" WHERE id = $1 AND "userId" = $2 RETURNING id', [id, userId]);
  }
}
