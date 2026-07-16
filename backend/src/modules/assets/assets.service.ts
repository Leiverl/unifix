import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class AssetsService {
  constructor(private db: DatabaseService) {}

  private async validatePosition(classroomId: string, posX?: number, posY?: number, excludeId?: string) {
    if (posX === undefined || posY === undefined) return;

    const classroom = await this.db.queryOne(
      `SELECT "gridWidth", "gridHeight" FROM "Classroom" WHERE id = $1`,
      [classroomId],
    );
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    if (posX < 1 || posX > classroom.gridWidth || posY < 0 || posY > classroom.gridHeight) {
      throw new BadRequestException('La posicion del activo esta fuera del mapa del aula');
    }

    const conflict = await this.db.queryOne(
      `SELECT id FROM "Asset" WHERE "classroomId" = $1 AND "posX" = $2 AND "posY" = $3${excludeId ? ' AND id != $4' : ''}`,
      excludeId ? [classroomId, posX, posY, excludeId] : [classroomId, posX, posY],
    );

    if (conflict) {
      throw new BadRequestException('Ya existe un activo en esa posicion');
    }
  }

  async findAll() {
    return this.db.queryMany(
      `SELECT a.*, json_build_object('id', c.id, 'name', c.name) as classroom
       FROM "Asset" a JOIN "Classroom" c ON c.id = a."classroomId"
       ORDER BY a."createdAt" DESC`,
    );
  }

  findByClassroom(classroomId: string) {
    return this.db.queryMany(
      `SELECT * FROM "Asset" WHERE "classroomId" = $1 ORDER BY "posY", "posX"`,
      [classroomId],
    );
  }

  async findOne(id: string) {
    const asset = await this.db.queryOne(
      `SELECT a.*, json_build_object('id', c.id, 'name', c.name) as classroom
       FROM "Asset" a JOIN "Classroom" c ON c.id = a."classroomId" WHERE a.id = $1`,
      [id],
    );
    if (!asset) throw new NotFoundException('Activo no encontrado');
    return asset;
  }

  async create(data: { classroomId: string; type: string; label: string; posX: number; posY: number; status?: string; icon?: string }) {
    await this.validatePosition(data.classroomId, data.posX, data.posY);

    const cols = ['"classroomId"', 'type', 'label', '"posX"', '"posY"'];
    const vals = [data.classroomId, data.type, data.label, data.posX, data.posY];
    const placeholders = ['$1', '$2::"AssetType"', '$3', '$4', '$5'];
    let idx = 6;

    if (data.status) { cols.push('status'); vals.push(data.status); placeholders.push(`$${idx++}::"AssetStatus"`); }
    if (data.icon !== undefined) { cols.push('icon'); vals.push(data.icon); placeholders.push(`$${idx++}`); }

    return this.db.queryOne(
      `INSERT INTO "Asset" (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`,
      vals,
    );
  }

  async update(id: string, data: { type?: string; label?: string; posX?: number; posY?: number; status?: string; icon?: string }) {
    const asset = await this.db.queryOne(
      `SELECT "classroomId", "posX", "posY" FROM "Asset" WHERE id = $1`,
      [id],
    );
    if (!asset) throw new NotFoundException('Activo no encontrado');

    await this.validatePosition(
      asset.classroomId,
      data.posX ?? asset.posX,
      data.posY ?? asset.posY,
      id,
    );

    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.type !== undefined) { sets.push(`type = $${idx++}::"AssetType"`); values.push(data.type); }
    if (data.label !== undefined) { sets.push(`label = $${idx++}`); values.push(data.label); }
    if (data.posX !== undefined) { sets.push(`"posX" = $${idx++}`); values.push(data.posX); }
    if (data.posY !== undefined) { sets.push(`"posY" = $${idx++}`); values.push(data.posY); }
    if (data.status !== undefined) { sets.push(`status = $${idx++}::"AssetStatus"`); values.push(data.status); }
    if (data.icon !== undefined) { sets.push(`icon = $${idx++}`); values.push(data.icon); }

    if (sets.length === 0) throw new NotFoundException('Activo no encontrado');

    values.push(id);
    return this.db.queryOne(
      `UPDATE "Asset" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
  }

  remove(id: string) {
    return this.db.queryOne('DELETE FROM "Asset" WHERE id = $1 RETURNING id', [id]);
  }
}
