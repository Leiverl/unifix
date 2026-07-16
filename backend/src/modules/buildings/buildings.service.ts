import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class BuildingsService {
  constructor(private db: DatabaseService) {}

  findAll() {
    return this.db.queryMany('SELECT * FROM "Building" ORDER BY "createdAt" DESC');
  }

  async findOne(id: string) {
    const building = await this.db.queryOne('SELECT * FROM "Building" WHERE id = $1', [id]);
    if (!building) throw new NotFoundException('Edificio no encontrado');

    const classrooms = await this.db.queryMany(
      'SELECT * FROM "Classroom" WHERE "buildingId" = $1 ORDER BY name',
      [id],
    );

    return { ...building, classrooms };
  }

  create(data: { name: string; code: string; floors: number }) {
    return this.db.queryOne(
      `INSERT INTO "Building" (name, code, floors) VALUES ($1, $2, $3) RETURNING *`,
      [data.name, data.code, data.floors],
    );
  }

  update(id: string, data: { name?: string; code?: string; floors?: number }) {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(data.name); }
    if (data.code !== undefined) { sets.push(`code = $${idx++}`); values.push(data.code); }
    if (data.floors !== undefined) { sets.push(`floors = $${idx++}`); values.push(data.floors); }

    if (sets.length === 0) return this.db.queryOne('SELECT * FROM "Building" WHERE id = $1', [id]);

    values.push(id);
    return this.db.queryOne(
      `UPDATE "Building" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
  }

  remove(id: string) {
    return this.db.queryOne('DELETE FROM "Building" WHERE id = $1 RETURNING id', [id]);
  }
}
