import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

function parseBadges(value: string) {
  try { return JSON.parse(value || '[]'); } catch { return []; }
}

@Injectable()
export class GamificationService {
  constructor(private db: DatabaseService) {}

  async getLeaderboard() {
    const users = await this.db.queryMany(
      `SELECT id, name, email, points, level, badges, role FROM "User" WHERE "isActive" = true ORDER BY points DESC LIMIT 50`,
    );

    const technicianIds = users.filter((u) => u.role === 'TECHNICIAN').map((u) => u.id);

    let resolvedCounts: Map<string, number> = new Map();
    if (technicianIds.length > 0) {
      const rows = await this.db.queryMany(
        `SELECT "assignedToId", COUNT(*)::int as cnt FROM "Ticket"
         WHERE "assignedToId" = ANY($1::text[]) AND status IN ('RESOLVED', 'CLOSED')
         GROUP BY "assignedToId"`,
        [technicianIds],
      );
      resolvedCounts = new Map(rows.map((r) => [r.assignedToId, r.cnt]));
    }

    return users.map((u, i) => ({
      rank: i + 1,
      ...u,
      badges: parseBadges(u.badges),
      ticketsResolved: resolvedCounts.get(u.id) ?? 0,
    }));
  }

  async getMyStats(userId: string) {
    const user = await this.db.queryOne(
      `SELECT id, name, email, points, level, badges, role FROM "User" WHERE id = $1`,
      [userId],
    );

    const counts = await this.db.queryOne(
      `SELECT
        COUNT(*)::int as "ticketCount",
        COUNT(*) FILTER (WHERE status = 'RESOLVED')::int as "resolvedCount"
       FROM "Ticket" WHERE "userId" = $1`,
      [userId],
    );

    const rank = await this.db.count(
      `SELECT COUNT(*) + 1 as count FROM "User" WHERE "isActive" = true AND points > (SELECT points FROM "User" WHERE id = $1)`,
      [userId],
    );

    return {
      ...user,
      badges: parseBadges(user?.badges || '[]'),
      ticketCount: counts.ticketCount,
      resolvedCount: counts.resolvedCount,
      rank,
    };
  }
}
