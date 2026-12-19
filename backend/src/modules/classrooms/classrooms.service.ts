import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class ClassroomsService {
  constructor(private db: DatabaseService) {}

  private validateGrid(gridWidth: number, gridHeight: number) {
    if (gridWidth < 4 || gridWidth > 20 || gridHeight < 4 || gridHeight > 20) {
      throw new BadRequestException('La malla del aula debe mantenerse entre 4x4 y 20x20');
    }
  }

  private async validateAssetPositions(
    classroomId: string,
    gridWidth: number,
    gridHeight: number,
    excludeId?: string,
  ) {
    const assets = await this.db.queryMany(
      `SELECT id, "posX", "posY" FROM "Asset" WHERE "classroomId" = $1${excludeId ? ' AND id != $2' : ''}`,
      excludeId ? [classroomId, excludeId] : [classroomId],
    );

    const used = new Set<string>();
    for (const asset of assets) {
      if (asset.posX < 1 || asset.posX > gridWidth || asset.posY < 0 || asset.posY > gridHeight) {
        throw new BadRequestException(`El activo ${asset.id} queda fuera del mapa del aula`);
      }
      const key = `${asset.posX}:${asset.posY}`;
      if (used.has(key)) throw new BadRequestException('Hay dos activos ubicados en la misma posicion');
      used.add(key);
    }
  }

  async findAll() {
    return this.db.queryMany(
      `SELECT c.id, c.name, c.floor, c.type, c."gridWidth", c."gridHeight", c."qrCode",
              json_build_object('id', b.id, 'name', b.name) as building,
              json_build_object(
                'assets', (SELECT COUNT(*) FROM "Asset" a WHERE a."classroomId" = c.id)::int,
                'tickets', (SELECT COUNT(*) FROM "Ticket" t WHERE t."classroomId" = c.id)::int
              ) as "_count"
       FROM "Classroom" c
       JOIN "Building" b ON b.id = c."buildingId"
       ORDER BY c.name`,
    );
  }

  async findOne(id: string) {
    const classroom = await this.db.queryOne(
      `SELECT c.*, json_build_object('id', b.id, 'name', b.name, 'code', b.code, 'floors', b.floors) as building
       FROM "Classroom" c JOIN "Building" b ON b.id = c."buildingId" WHERE c.id = $1`,
      [id],
    );
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const assets = await this.db.queryMany(
      `SELECT id, "classroomId", type, label, "posX", "posY", status, icon
       FROM "Asset" WHERE "classroomId" = $1 ORDER BY "posY", "posX"`,
      [id],
    );

    return { ...classroom, assets };
  }

  async getMap(id: string) {
    const classroom = await this.db.queryOne(
      `SELECT id, name, floor, type, "gridWidth", "gridHeight" FROM "Classroom" WHERE id = $1`,
      [id],
    );
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const assets = await this.db.queryMany(
      `SELECT id, "classroomId", type, label, "posX", "posY", status, icon
       FROM "Asset" WHERE "classroomId" = $1 ORDER BY "posY", "posX"`,
      [id],
    );

    return { classroom, assets, gridWidth: classroom.gridWidth, gridHeight: classroom.gridHeight };
  }

  create(data: { name: string; buildingId: string; floor: number; type: string; gridWidth?: number; gridHeight?: number }) {
    this.validateGrid(data.gridWidth ?? 8, data.gridHeight ?? 6);
    return this.db.queryOne(
      `INSERT INTO "Classroom" (name, "buildingId", floor, type, "gridWidth", "gridHeight")
       VALUES ($1, $2, $3, $4::"RoomType", $5, $6) RETURNING *`,
      [data.name, data.buildingId, data.floor, data.type, data.gridWidth ?? 8, data.gridHeight ?? 6],
    );
  }

  async update(id: string, data: { name?: string; floor?: number; type?: string; gridWidth?: number; gridHeight?: number }) {
    const classroom = await this.db.queryOne('SELECT * FROM "Classroom" WHERE id = $1', [id]);
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const nextGridWidth = data.gridWidth ?? classroom.gridWidth;
    const nextGridHeight = data.gridHeight ?? classroom.gridHeight;
    this.validateGrid(nextGridWidth, nextGridHeight);
    await this.validateAssetPositions(id, nextGridWidth, nextGridHeight);

    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(data.name); }
    if (data.floor !== undefined) { sets.push(`floor = $${idx++}`); values.push(data.floor); }
    if (data.type !== undefined) { sets.push(`type = $${idx++}::"RoomType"`); values.push(data.type); }
    if (data.gridWidth !== undefined) { sets.push(`"gridWidth" = $${idx++}`); values.push(data.gridWidth); }
    if (data.gridHeight !== undefined) { sets.push(`"gridHeight" = $${idx++}`); values.push(data.gridHeight); }

    if (sets.length === 0) return this.findOne(id);

    values.push(id);
    await this.db.queryOne(
      `UPDATE "Classroom" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
    return this.findOne(id);
  }

  async updateLayout(
    id: string,
    data: { gridWidth?: number; gridHeight?: number; assets?: Array<{ id: string; posX: number; posY: number }> },
  ) {
    const classroom = await this.db.queryOne('SELECT * FROM "Classroom" WHERE id = $1', [id]);
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const nextGridWidth = data.gridWidth ?? classroom.gridWidth;
    const nextGridHeight = data.gridHeight ?? classroom.gridHeight;
    this.validateGrid(nextGridWidth, nextGridHeight);

    const existingAssets = await this.db.queryMany(
      `SELECT id, "posX", "posY" FROM "Asset" WHERE "classroomId" = $1`,
      [id],
    );
    const assetOverrides = new Map((data.assets || []).map((a) => [a.id, a]));
    const nextAssets = existingAssets.map((asset) => {
      const override = assetOverrides.get(asset.id);
      return override ? { ...asset, posX: override.posX, posY: override.posY } : asset;
    });

    const used = new Set<string>();
    for (const asset of nextAssets) {
      if (asset.posX < 1 || asset.posX > nextGridWidth || asset.posY < 0 || asset.posY > nextGridHeight) {
        throw new BadRequestException(`El activo ${asset.id} queda fuera del mapa del aula`);
      }
      const key = `${asset.posX}:${asset.posY}`;
      if (used.has(key)) throw new BadRequestException('Hay dos activos ubicados en la misma posicion');
      used.add(key);
    }

    const allowedAssetIds = new Set(existingAssets.map((asset) => asset.id));

    await this.db.transaction(async (query) => {
      await query(
        `UPDATE "Classroom" SET "gridWidth" = $1, "gridHeight" = $2 WHERE id = $3`,
        [nextGridWidth, nextGridHeight, id],
      );

      for (const asset of data.assets || []) {
        if (!allowedAssetIds.has(asset.id)) continue;
        await query(
          `UPDATE "Asset" SET "posX" = $1, "posY" = $2 WHERE id = $3 AND "classroomId" = $4`,
          [asset.posX, asset.posY, asset.id, id],
        );
      }
    });

    return this.getMap(id);
  }

  async remove(id: string) {
    const classroom = await this.db.queryOne(
      `SELECT id,
              (SELECT COUNT(*) FROM "Asset" WHERE "classroomId" = $1)::int as "assetCount",
              (SELECT COUNT(*) FROM "Ticket" WHERE "classroomId" = $1)::int as "ticketCount"
       FROM "Classroom" WHERE id = $1`,
      [id],
    );

    if (!classroom) throw new NotFoundException('Aula no encontrada');
    if (classroom.ticketCount > 0) {
      throw new BadRequestException('No se puede eliminar el aula porque ya tiene tickets asociados');
    }

    await this.db.transaction(async (query) => {
      await query('DELETE FROM "Asset" WHERE "classroomId" = $1', [id]);
      await query('DELETE FROM "Classroom" WHERE id = $1', [id]);
    });

    return { success: true };
  }
}
