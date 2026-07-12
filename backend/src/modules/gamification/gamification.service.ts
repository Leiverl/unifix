import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

function parseBadges(value: string) {
  try {
    return JSON.parse(value || '[]');
  } catch {
    return [];
  }
}

@Injectable()
export class GamificationService {
  constructor(private prisma: PrismaService) {}

  async getLeaderboard() {
    const users = await this.prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, points: true, level: true, badges: true, role: true },
      orderBy: { points: 'desc' },
      take: 50,
    });

    const technicianIds = users.filter((user) => user.role === 'TECHNICIAN').map((user) => user.id);
    const resolvedCounts = technicianIds.length
      ? await this.prisma.ticket.groupBy({
          by: ['assignedToId'],
          where: { assignedToId: { in: technicianIds }, status: { in: ['RESOLVED', 'CLOSED'] } },
          _count: { _all: true },
        })
      : [];

    return users.map((u, i) => ({
      rank: i + 1,
      ...u,
      badges: parseBadges(u.badges),
      ticketsResolved: resolvedCounts.find((entry) => entry.assignedToId === u.id)?._count._all ?? 0,
    }));
  }

  async getMyStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, points: true, level: true, badges: true, role: true },
    });

    const ticketCount = await this.prisma.ticket.count({ where: { userId } });
    const resolvedCount = await this.prisma.ticket.count({ where: { userId, status: 'RESOLVED' } });

    const rank = await this.prisma.user.count({
      where: { isActive: true, points: { gt: user?.points || 0 } },
    });

    return { ...user, badges: parseBadges(user?.badges || '[]'), ticketCount, resolvedCount, rank: rank + 1 };
  }
}
