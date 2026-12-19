import { Controller, Get, Post, Put, Patch, Delete, Param, Body, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketsGateway } from './tickets.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Priority, Role, TicketStatus } from '../../common/enums';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(
    private ticketsService: TicketsService,
    private ticketsGateway: TicketsGateway,
    private notificationsService: NotificationsService,
  ) {}

  @Get()
  findAll(
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
    @Query('limit') limit?: string,
    @Query('status') status?: TicketStatus,
    @Query('priority') priority?: Priority,
    @Query('classroomId') classroomId?: string,
    @Query('assignedToId') assignedToId?: string,
  ) {
    if (role === Role.STUDENT) {
      return this.ticketsService.findByUser(userId);
    }

    return this.ticketsService.findAll({
      limit: limit ? parseInt(limit, 10) : undefined,
      status,
      priority,
      classroomId,
      assignedToId,
    });
  }

  @Get('my')
  findMy(@CurrentUser('id') userId: string) {
    return this.ticketsService.findByUser(userId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('role') role: Role) {
    const ticket = await this.ticketsService.findOne(id);
    if (role === Role.STUDENT && ticket.user?.id !== userId) {
      throw new ForbiddenException('No tienes permisos para ver este ticket');
    }
    return ticket;
  }

  @Post()
  async create(
    @Body() data: { title: string; description: string; priority?: Priority; assetId: string; classroomId: string; photoUrl?: string },
    @CurrentUser('id') userId: string,
    @CurrentUser('name') userName: string,
  ) {
    const ticket = await this.ticketsService.create({ ...data, userId });
    const fullTicket = await this.ticketsService.findOne(ticket.id);
    this.ticketsGateway.emitTicketCreated(fullTicket);

    try {
      const managerIds = await this.notificationsService.getActiveUserIdsByRoles([Role.ADMIN, Role.TECHNICIAN]);
      await this.notificationsService.notifyUsers(managerIds.filter((id) => id !== userId), {
        title: 'Nuevo ticket registrado',
        body: `${userName} reportó "${fullTicket.title}" en ${fullTicket.classroom?.name || 'un espacio'}.`,
        type: 'TICKET_CREATED',
      });
    } catch {
      // Una falla al notificar no debe impedir que el ticket se cree correctamente.
    }

    return fullTicket;
  }

  @Put(':id')
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser('id') currentUserId: string,
    @CurrentUser('name') currentUserName: string,
    @CurrentUser('role') role: Role,
    @Body() data: { title?: string; description?: string; priority?: Priority; status?: TicketStatus; assignedToId?: string; resolutionNote?: string; photoUrl?: string },
  ) {
    if (role === Role.STUDENT) {
      throw new ForbiddenException('No tienes permisos para actualizar tickets');
    }

    const ticket = await this.ticketsService.update(id, data);
    const fullTicket = await this.ticketsService.findOne(ticket.id);
    if (data.status === TicketStatus.RESOLVED) this.ticketsGateway.emitTicketResolved(fullTicket);
    else this.ticketsGateway.emitTicketUpdated(fullTicket);

    const notifications: Promise<any>[] = [];
    const ownerId = fullTicket.user?.id as string | undefined;
    const assignedToId = fullTicket.assignedTo?.id as string | undefined;

    if (data.assignedToId && assignedToId && assignedToId !== currentUserId) {
      notifications.push(this.notificationsService.createAndDispatch({
        userId: assignedToId,
        title: 'Ticket asignado',
        body: `${currentUserName} te asignó "${fullTicket.title}".`,
        type: 'TICKET_ASSIGNED',
      }));
    }

    if (data.status === TicketStatus.IN_PROGRESS && ownerId && ownerId !== currentUserId) {
      notifications.push(this.notificationsService.createAndDispatch({
        userId: ownerId,
        title: 'Ticket en atención',
        body: `Tu ticket "${fullTicket.title}" ya está siendo atendido.`,
        type: 'TICKET_IN_PROGRESS',
      }));
    }

    if (data.status === TicketStatus.RESOLVED && ownerId) {
      notifications.push(this.notificationsService.createAndDispatch({
        userId: ownerId,
        title: 'Ticket resuelto',
        body: `Tu ticket "${fullTicket.title}" fue marcado como resuelto.`,
        type: 'TICKET_RESOLVED',
      }));
    }

    if (data.status === TicketStatus.CLOSED && ownerId) {
      notifications.push(this.notificationsService.createAndDispatch({
        userId: ownerId,
        title: 'Ticket cerrado',
        body: `Tu ticket "${fullTicket.title}" fue cerrado.`,
        type: 'TICKET_CLOSED',
      }));
    }

    try {
      await Promise.all(notifications);
    } catch {
      // La actualización del ticket ya quedó aplicada; no fallar la respuesta por una notificación.
    }
    return fullTicket;
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('role') role: Role) {
    if (role !== Role.ADMIN) {
      throw new ForbiddenException('Solo administradores pueden eliminar tickets');
    }

    return this.ticketsService.remove(id);
  }
}
