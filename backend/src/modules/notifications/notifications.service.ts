import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class NotificationsService {
  constructor(private db: DatabaseService) {}

  findByUser(userId: string) {
    return this.db.queryMany(
      'SELECT * FROM "Notification" WHERE "userId" = $1 ORDER BY "createdAt" DESC',
      [userId],
    );
  }

  markAsRead(id: string) {
    return this.db.queryOne(
      'UPDATE "Notification" SET read = true WHERE id = $1 RETURNING *',
      [id],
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

  remove(id: string) {
    return this.db.queryOne('DELETE FROM "Notification" WHERE id = $1 RETURNING id', [id]);
  }
}
