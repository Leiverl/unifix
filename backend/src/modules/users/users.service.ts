import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

function parseBadges(value: string) {
  try {
    return JSON.parse(value || '[]');
  } catch {
    return [];
  }
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, points: true, level: true, badges: true, isActive: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }).then((users) => users.map((user) => ({ ...user, badges: parseBadges(user.badges) })));
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, points: true, level: true, badges: true, isActive: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return { ...user, badges: parseBadges(user.badges) };
  }

  async findProfile(id: string) {
    return this.findOne(id);
  }

  update(id: string, data: { name?: string; email?: string; role?: Role; isActive?: boolean }) {
    return this.prisma.user.update({ where: { id }, data });
  }

  async updateProfile(id: string, data: { name?: string; email?: string; password?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const updateData: { name?: string; email?: string; password?: string } = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.password) updateData.password = await bcrypt.hash(data.password, 10);

    const updated = await this.prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, email: true, name: true, role: true, points: true, level: true, badges: true, isActive: true, createdAt: true },
    });

    return { ...updated, badges: parseBadges(updated.badges) };
  }

  remove(id: string) {
    return this.prisma.user.delete({ where: { id } });
  }
}
