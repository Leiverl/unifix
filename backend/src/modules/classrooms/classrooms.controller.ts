import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ClassroomsService } from './classrooms.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role, RoomType } from '../../common/enums';

@Controller('classrooms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClassroomsController {
  constructor(private classroomsService: ClassroomsService) {}

  @Get()
  findAll() {
    return this.classroomsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.classroomsService.findOne(id);
  }

  @Get(':id/map')
  getMap(@Param('id') id: string) {
    return this.classroomsService.getMap(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  create(@Body() data: { name: string; buildingId: string; floor: number; type: RoomType; gridWidth?: number; gridHeight?: number }) {
    return this.classroomsService.create(data);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  update(@Param('id') id: string, @Body() data: { name?: string; floor?: number; type?: RoomType; gridWidth?: number; gridHeight?: number }) {
    return this.classroomsService.update(id, data);
  }

  @Put(':id/layout')
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  updateLayout(
    @Param('id') id: string,
    @Body() data: { gridWidth?: number; gridHeight?: number; assets?: Array<{ id: string; posX: number; posY: number }> },
  ) {
    return this.classroomsService.updateLayout(id, data);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  remove(@Param('id') id: string) {
    return this.classroomsService.remove(id);
  }
}
