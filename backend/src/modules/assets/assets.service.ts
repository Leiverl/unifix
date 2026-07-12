import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AssetType, AssetStatus } from '@prisma/client';

@Injectable()
export class AssetsService {
  constructor(private prisma: PrismaService) {}

  private async validatePosition(classroomId: string, posX?: number, posY?: number, excludeId?: string) {
    if (posX === undefined || posY === undefined) return;

    const classroom = await this.prisma.classroom.findUnique({
      where: { id: classroomId },
      select: { gridWidth: true, gridHeight: true },
    });

    if (!classroom) {
      throw new NotFoundException('Aula no encontrada');
    }

    if (posX < 1 || posX > classroom.gridWidth || posY < 0 || posY > classroom.gridHeight) {
      throw new BadRequestException('La posicion del activo esta fuera del mapa del aula');
    }

    const conflict = await this.prisma.asset.findFirst({
      where: {
        classroomId,
        posX,
        posY,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (conflict) {
      throw new BadRequestException('Ya existe un activo en esa posicion');
    }
  }

  findAll() {
    return this.prisma.asset.findMany({
      include: { classroom: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findByClassroom(classroomId: string) {
    return this.prisma.asset.findMany({
      where: { classroomId },
      orderBy: [{ posY: 'asc' }, { posX: 'asc' }],
    });
  }

  async findOne(id: string) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
      include: { classroom: true },
    });
    if (!asset) throw new NotFoundException('Activo no encontrado');
    return asset;
  }

  async create(data: { classroomId: string; type: AssetType; label: string; posX: number; posY: number; status?: AssetStatus; icon?: string }) {
    await this.validatePosition(data.classroomId, data.posX, data.posY);
    return this.prisma.asset.create({ data });
  }

  async update(id: string, data: { type?: AssetType; label?: string; posX?: number; posY?: number; status?: AssetStatus; icon?: string }) {
    const asset = await this.prisma.asset.findUnique({ where: { id }, select: { classroomId: true, posX: true, posY: true } });
    if (!asset) {
      throw new NotFoundException('Activo no encontrado');
    }

    await this.validatePosition(asset.classroomId, data.posX ?? asset.posX, data.posY ?? asset.posY, id);
    return this.prisma.asset.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.asset.delete({ where: { id } });
  }
}
