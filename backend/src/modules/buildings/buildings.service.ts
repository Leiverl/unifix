import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BuildingsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.building.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const building = await this.prisma.building.findUnique({
      where: { id },
      include: { classrooms: true },
    });
    if (!building) throw new NotFoundException('Edificio no encontrado');
    return building;
  }

  create(data: { name: string; code: string; floors: number }) {
    return this.prisma.building.create({ data });
  }

  update(id: string, data: { name?: string; code?: string; floors?: number }) {
    return this.prisma.building.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.building.delete({ where: { id } });
  }
}
