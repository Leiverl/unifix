import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as bcrypt from 'bcryptjs';

function parseBadges(value: string) {
  try { return JSON.parse(value || '[]'); } catch { return []; }
}

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  async findAll() {
    const users = await this.db.queryMany(
      `SELECT id, email, name, role, points, level, badges, "isActive", "createdAt" FROM "User" ORDER BY "createdAt" DESC`,
    );
    return users.map((user) => ({ ...user, badges: parseBadges(user.badges) }));
  }

  async findOne(id: string) {
    const user = await this.db.queryOne(
      `SELECT id, email, name, role, points, level, badges, "isActive", "createdAt" FROM "User" WHERE id = $1`,
      [id],
    );
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return { ...user, badges: parseBadges(user.badges) };
  }

  async findProfile(id: string) {
    return this.findOne(id);
  }

  async update(id: string, data: { name?: string; email?: string; role?: string; isActive?: boolean }) {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(data.name); }
    if (data.email !== undefined) { sets.push(`email = $${idx++}`); values.push(data.email); }
    if (data.role !== undefined) { sets.push(`role = $${idx++}`); values.push(data.role); }
    if (data.isActive !== undefined) { sets.push(`"isActive" = $${idx++}`); values.push(data.isActive); }

    if (sets.length === 0) return this.findOne(id);

    values.push(id);
    return this.db.queryOne(
      `UPDATE "User" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, points, level, badges, "isActive", "createdAt"`,
      values,
    );
  }

  async updateProfile(id: string, data: { name?: string; email?: string; password?: string }) {
    const user = await this.db.queryOne('SELECT id FROM "User" WHERE id = $1', [id]);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(data.name); }
    if (data.email !== undefined) { sets.push(`email = $${idx++}`); values.push(data.email); }
    if (data.password) {
      const hashed = await bcrypt.hash(data.password, 10);
      sets.push(`password = $${idx++}`);
      values.push(hashed);
    }

    if (sets.length === 0) return this.findOne(id);

    values.push(id);
    const updated = await this.db.queryOne(
      `UPDATE "User" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, points, level, badges, "isActive", "createdAt"`,
      values,
    );
    return { ...updated, badges: parseBadges(updated.badges) };
  }

  remove(id: string) {
    return this.db.queryOne('DELETE FROM "User" WHERE id = $1 RETURNING id', [id]);
  }
}
