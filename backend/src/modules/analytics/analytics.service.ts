import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getKpis() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      totalUsers,
      totalAssets,
      damagedAssets,
      resolvedToday,
      criticalOpen,
      resolvedWithTimes,
    ] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.count({ where: { status: 'OPEN' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: 'RESOLVED' } }),
      this.prisma.ticket.count({ where: { status: 'CLOSED' } }),
      this.prisma.user.count(),
      this.prisma.asset.count(),
      this.prisma.asset.count({ where: { status: 'DAMAGED' } }),
      this.prisma.ticket.count({ where: { resolvedAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { status: 'OPEN', priority: 'CRITICAL' } }),
      this.prisma.ticket.findMany({
        where: { resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
    ]);

    const activeTickets = openTickets + inProgressTickets;
    const avgResolutionHours = resolvedWithTimes.length
      ? resolvedWithTimes.reduce((acc, item) => {
          const resolvedAt = item.resolvedAt as Date;
          return acc + (resolvedAt.getTime() - item.createdAt.getTime()) / (1000 * 60 * 60);
        }, 0) / resolvedWithTimes.length
      : 0;
    const coverageRate = totalAssets > 0 ? Math.round(((totalAssets - damagedAssets) / totalAssets) * 100) : 100;

    return {
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      totalUsers,
      totalAssets,
      damagedAssets,
      activeTickets,
      resolvedToday,
      urgentPending: criticalOpen,
      avgResolutionHours: Number(avgResolutionHours.toFixed(1)),
      avgResolutionTime: `${avgResolutionHours.toFixed(1)} h`,
      coverageRate,
    };
  }

  async getTrends(days = 30) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const tickets = await this.prisma.ticket.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, resolvedAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const byDay: Record<string, { date: string; total: number; resolved: number; opened: number; name: string; tickets: number }> = {};
    for (const t of tickets) {
      const day = t.createdAt.toISOString().split('T')[0];
      if (!byDay[day]) byDay[day] = { date: day, total: 0, resolved: 0, opened: 0, name: day.slice(5), tickets: 0 };
      byDay[day].total++;
      byDay[day].opened++;
      byDay[day].tickets++;
      if (t.resolvedAt) byDay[day].resolved++;
    }

    return Object.values(byDay);
  }

  async getPredictions() {
    const tickets = await this.prisma.ticket.findMany({
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const byMonth: Record<string, number> = {};
    for (const t of tickets) {
      const month = t.createdAt.toISOString().slice(0, 7);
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
    const assets = await this.prisma.asset.findMany({
      select: {
        id: true,
        label: true,
        type: true,
        classroom: { select: { name: true } },
        _count: { select: { tickets: true } },
      },
      orderBy: { tickets: { _count: 'desc' } },
      take: limit,
    });

    return assets.map((a) => ({
      id: a.id,
      label: a.label,
      type: a.type,
      classroom: a.classroom.name,
      ticketCount: a._count.tickets,
    }));
  }
}
