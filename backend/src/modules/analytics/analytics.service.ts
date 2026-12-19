import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class AnalyticsService {
  constructor(private db: DatabaseService) {}

  async getKpis() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [counts, users, assets] = await Promise.all([
      this.db.queryOne(`
        SELECT
          COUNT(*)::int as "totalTickets",
          COUNT(*) FILTER (WHERE status = 'OPEN')::int as "openTickets",
          COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int as "inProgressTickets",
          COUNT(*) FILTER (WHERE status = 'RESOLVED')::int as "resolvedTickets",
          COUNT(*) FILTER (WHERE status = 'CLOSED')::int as "closedTickets",
          COUNT(*) FILTER (WHERE status = 'OPEN' AND priority = 'CRITICAL')::int as "criticalOpen",
          COUNT(*) FILTER (WHERE "resolvedAt" >= $1)::int as "resolvedToday"
        FROM "Ticket"
      `, [today]),
      this.db.queryOne('SELECT COUNT(*)::int as "totalUsers" FROM "User"'),
      this.db.queryOne(`
        SELECT
          COUNT(*)::int as "totalAssets",
          COUNT(*) FILTER (WHERE status = 'DAMAGED')::int as "damagedAssets"
        FROM "Asset"
      `),
    ]);

    const resolvedTickets = await this.db.queryMany(
      `SELECT "createdAt", "resolvedAt" FROM "Ticket" WHERE "resolvedAt" IS NOT NULL`,
    );

    const activeTickets = counts.openTickets + counts.inProgressTickets;

    const avgResolutionHours = resolvedTickets.length
      ? resolvedTickets.reduce((acc, item) => {
          return acc + (new Date(item.resolvedAt).getTime() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60);
        }, 0) / resolvedTickets.length
      : 0;

    const totalAssets = assets?.totalAssets ?? 0;
    const damagedAssets = assets?.damagedAssets ?? 0;
    const coverageRate = totalAssets > 0
      ? Math.round(((totalAssets - damagedAssets) / totalAssets) * 100)
      : 100;

    return {
      totalTickets: counts.totalTickets,
      openTickets: counts.openTickets,
      inProgressTickets: counts.inProgressTickets,
      resolvedTickets: counts.resolvedTickets,
      closedTickets: counts.closedTickets,
      totalUsers: users?.totalUsers ?? 0,
      totalAssets,
      damagedAssets,
      activeTickets,
      resolvedToday: counts.resolvedToday,
      urgentPending: counts.criticalOpen,
      avgResolutionHours: Number(avgResolutionHours.toFixed(1)),
      avgResolutionTime: `${avgResolutionHours.toFixed(1)} h`,
      coverageRate,
    };
  }

  async getTrends(days = 30) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const tickets = await this.db.queryMany(
      `SELECT "createdAt", "resolvedAt" FROM "Ticket" WHERE "createdAt" >= $1 ORDER BY "createdAt"`,
      [since],
    );

    const byDay: Record<string, { date: string; total: number; resolved: number; opened: number; name: string; tickets: number }> = {};
    for (const t of tickets) {
      const day = new Date(t.createdAt).toISOString().split('T')[0];
      if (!byDay[day]) byDay[day] = { date: day, total: 0, resolved: 0, opened: 0, name: day.slice(5), tickets: 0 };
      byDay[day].total++;
      byDay[day].opened++;
      byDay[day].tickets++;
      if (t.resolvedAt) byDay[day].resolved++;
    }

    return Object.values(byDay);
  }

  async getPredictions() {
    const tickets = await this.db.queryMany(
      `SELECT "createdAt" FROM "Ticket" ORDER BY "createdAt"`,
    );

    const byMonth: Record<string, number> = {};
    for (const t of tickets) {
      const month = new Date(t.createdAt).toISOString().slice(0, 7);
      byMonth[month] = (byMonth[month] || 0) + 1;
    }

    const months = Object.values(byMonth);
    const avg = months.length > 0 ? months.reduce((a, b) => a + b, 0) / months.length : 0;
    const predictedNextMonth = Math.round(avg * 1.1);

    return {
      averageMonthlyTickets: Math.round(avg),
      predictedNextMonth,
      predictedNextWeek: Math.max(1, Math.round((avg / 4.3) * 1.1)),
      monthlyData: byMonth,
    };
  }

  async getTopAssets(limit = 10) {
    const assets = await this.db.queryMany(
      `SELECT a.id, a.label, a.type, c.name as classroom, COUNT(t.id)::int as "ticketCount"
       FROM "Asset" a
       JOIN "Classroom" c ON c.id = a."classroomId"
       LEFT JOIN "Ticket" t ON t."assetId" = a.id
       GROUP BY a.id, a.label, a.type, c.name
       ORDER BY COUNT(t.id) DESC
       LIMIT $1`,
      [limit],
    );

    return assets;
  }
}
