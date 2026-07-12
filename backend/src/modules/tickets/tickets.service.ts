import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TicketStatus, Priority } from '@prisma/client';

const ticketSummarySelect = {
  id: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  createdAt: true,
  resolvedAt: true,
  resolutionNote: true,
  photoUrl: true,
  user: { select: { id: true, name: true, email: true } },
  asset: { select: { id: true, label: true, type: true, status: true } },
  classroom: { select: { id: true, name: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
} as const;

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  findAll(filters?: { limit?: number; status?: TicketStatus; priority?: Priority; classroomId?: string; assignedToId?: string }) {
    return this.prisma.ticket.findMany({
      where: {
        status: filters?.status,
        priority: filters?.priority,
        classroomId: filters?.classroomId,
        assignedToId: filters?.assignedToId,
      },
      select: ticketSummarySelect,
      orderBy: { createdAt: 'desc' },
      take: filters?.limit,
    });
  }

  findByUser(userId: string) {
    return this.prisma.ticket.findMany({
      where: { userId },
      select: ticketSummarySelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      select: ticketSummarySelect,
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return ticket;
  }

  create(data: { title: string; description: string; priority?: Priority; userId: string; assetId: string; classroomId: string; photoUrl?: string }) {
    return this.prisma.ticket.create({ data });
  }

  update(id: string, data: { title?: string; description?: string; priority?: Priority; status?: TicketStatus; assignedToId?: string; resolutionNote?: string; photoUrl?: string }) {
    const updateData: any = { ...data };
    if (data.status === TicketStatus.RESOLVED) updateData.resolvedAt = new Date();
    return this.prisma.ticket.update({ where: { id }, data: updateData });
  }

  remove(id: string) {
    return this.prisma.ticket.delete({ where: { id } });
  }
}
