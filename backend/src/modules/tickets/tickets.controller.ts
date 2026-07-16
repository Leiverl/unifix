import { Controller, Get, Post, Put, Patch, Delete, Param, Body, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketsGateway } from './tickets.gateway';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Priority, Role, TicketStatus } from '../../common/enums';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(
    private ticketsService: TicketsService,
    private ticketsGateway: TicketsGateway,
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
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Post()
  async create(
    @Body() data: { title: string; description: string; priority?: Priority; assetId: string; classroomId: string; photoUrl?: string },
    @CurrentUser('id') userId: string,
  ) {
    const ticket = await this.ticketsService.create({ ...data, userId });
    const fullTicket = await this.ticketsService.findOne(ticket.id);
    this.ticketsGateway.emitTicketCreated(fullTicket);
    return fullTicket;
  }

  @Put(':id')
  @Patch(':id')
  async update(
    @Param('id') id: string,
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
