import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RoomType } from '@prisma/client';

@Injectable()
export class ClassroomsService {
  constructor(private prisma: PrismaService) {}

  private getClassroomListSelect() {
    return {
      id: true,
      name: true,
      floor: true,
      type: true,
      gridWidth: true,
      gridHeight: true,
      qrCode: true,
      building: { select: { id: true, name: true } },
      _count: { select: { assets: true, tickets: true } },
    };
  }

  private getClassroomMapSelect() {
    return {
      id: true,
      name: true,
      floor: true,
      type: true,
      gridWidth: true,
      gridHeight: true,
      assets: {
        select: {
          id: true,
          classroomId: true,
          type: true,
          label: true,
          posX: true,
          posY: true,
          status: true,
          icon: true,
        },
        orderBy: [{ posY: 'asc' as const }, { posX: 'asc' as const }],
      },
    };
  }

  private validateGrid(gridWidth: number, gridHeight: number) {
    if (gridWidth < 4 || gridWidth > 20 || gridHeight < 4 || gridHeight > 20) {
      throw new BadRequestException('La malla del aula debe mantenerse entre 4x4 y 20x20');
    }
  }

  private validateAssetPositions(
    assets: Array<{ id: string; posX: number; posY: number }>,
    gridWidth: number,
    gridHeight: number,
  ) {
    const used = new Set<string>();

    for (const asset of assets) {
      if (asset.posX < 1 || asset.posX > gridWidth || asset.posY < 0 || asset.posY > gridHeight) {
        throw new BadRequestException(`El activo ${asset.id} queda fuera del mapa del aula`);
      }

      const key = `${asset.posX}:${asset.posY}`;
      if (used.has(key)) {
        throw new BadRequestException('Hay dos activos ubicados en la misma posicion');
      }

      used.add(key);
    }
  }

  findAll() {
    return this.prisma.classroom.findMany({
      select: this.getClassroomListSelect(),
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      select: {
        ...this.getClassroomMapSelect(),
        building: { select: { id: true, name: true, code: true, floors: true } },
      },
    });
    if (!classroom) throw new NotFoundException('Aula no encontrada');
    return classroom;
  }

  async getMap(id: string) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      select: this.getClassroomMapSelect(),
    });
    if (!classroom) throw new NotFoundException('Aula no encontrada');
    return { classroom, assets: classroom.assets, gridWidth: classroom.gridWidth, gridHeight: classroom.gridHeight };
  }

  create(data: { name: string; buildingId: string; floor: number; type: RoomType; gridWidth?: number; gridHeight?: number }) {
    this.validateGrid(data.gridWidth ?? 8, data.gridHeight ?? 6);
    return this.prisma.classroom.create({ data });
  }

  async update(id: string, data: { name?: string; floor?: number; type?: RoomType; gridWidth?: number; gridHeight?: number }) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      include: { assets: { select: { id: true, posX: true, posY: true } } },
    });

    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const nextGridWidth = data.gridWidth ?? classroom.gridWidth;
    const nextGridHeight = data.gridHeight ?? classroom.gridHeight;

    this.validateGrid(nextGridWidth, nextGridHeight);
    this.validateAssetPositions(classroom.assets, nextGridWidth, nextGridHeight);

    return this.prisma.classroom.update({ where: { id }, data });
  }

  async updateLayout(
    id: string,
    data: { gridWidth?: number; gridHeight?: number; assets?: Array<{ id: string; posX: number; posY: number }> },
  ) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      include: { assets: { select: { id: true, posX: true, posY: true } } },
    });

    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const nextGridWidth = data.gridWidth ?? classroom.gridWidth;
    const nextGridHeight = data.gridHeight ?? classroom.gridHeight;

    this.validateGrid(nextGridWidth, nextGridHeight);

    const assetOverrides = new Map((data.assets || []).map((asset) => [asset.id, asset]));
    const nextAssets = classroom.assets.map((asset) => {
      const override = assetOverrides.get(asset.id);
      return override ? { ...asset, posX: override.posX, posY: override.posY } : asset;
    });

    this.validateAssetPositions(nextAssets, nextGridWidth, nextGridHeight);

    await this.prisma.$transaction([
      this.prisma.classroom.update({
        where: { id },
        data: {
          gridWidth: nextGridWidth,
          gridHeight: nextGridHeight,
        },
      }),
      ...nextAssets
        .filter((asset) => assetOverrides.has(asset.id))
        .map((asset) => this.prisma.asset.update({
          where: { id: asset.id },
          data: { posX: asset.posX, posY: asset.posY },
        })),
    ]);

    return this.getMap(id);
  }

  async remove(id: string) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      include: {
        _count: { select: { assets: true, tickets: true } },
      },
    });

    if (!classroom) {
      throw new NotFoundException('Aula no encontrada');
    }

    if (classroom._count.tickets > 0) {
      throw new BadRequestException('No se puede eliminar el aula porque ya tiene tickets asociados');
    }

    await this.prisma.$transaction([
      this.prisma.asset.deleteMany({ where: { classroomId: id } }),
      this.prisma.classroom.delete({ where: { id } }),
    ]);

    return { success: true };
  }
}
