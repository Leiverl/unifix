import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { AssetsService } from './assets.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role, AssetType, AssetStatus } from '../../common/enums';

@Controller('assets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssetsController {
  constructor(private assetsService: AssetsService) {}

  @Get()
  findAll(@Query('classroomId') classroomId?: string) {
    if (classroomId) return this.assetsService.findByClassroom(classroomId);
    return this.assetsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.assetsService.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  create(@Body() data: { classroomId: string; type: AssetType; label: string; posX: number; posY: number; status?: AssetStatus; icon?: string }) {
    return this.assetsService.create(data);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  update(@Param('id') id: string, @Body() data: { type?: AssetType; label?: string; posX?: number; posY?: number; status?: AssetStatus; icon?: string }) {
    return this.assetsService.update(id, data);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.TECHNICIAN)
  remove(@Param('id') id: string) {
    return this.assetsService.remove(id);
  }
}
