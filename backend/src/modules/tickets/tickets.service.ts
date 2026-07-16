import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

const ticketColumns = `t.id, t.title, t.description, t.priority, t.status, t."createdAt", t."resolvedAt", t."resolutionNote", t."photoUrl",
  json_build_object('id', u.id, 'name', u.name, 'email', u.email) as "user",
  json_build_object('id', a.id, 'label', a.label, 'type', a.type, 'status', a.status) as asset,
  json_build_object('id', c.id, 'name', c.name) as classroom,
  CASE WHEN t."assignedToId" IS NOT NULL THEN json_build_object('id', tech.id, 'name', tech.name, 'email', tech.email) ELSE NULL END as "assignedTo"`;

const ticketFrom = `FROM "Ticket" t
  JOIN "User" u ON u.id = t."userId"
  JOIN "Asset" a ON a.id = t."assetId"
  JOIN "Classroom" c ON c.id = t."classroomId"
  LEFT JOIN "User" tech ON tech.id = t."assignedToId"`;

@Injectable()
export class TicketsService {
  constructor(private db: DatabaseService) {}

  findAll(filters?: { limit?: number; status?: string; priority?: string; classroomId?: string; assignedToId?: string }) {
    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (filters?.status) { conditions.push(`t.status = $${idx++}`); values.push(filters.status); }
    if (filters?.priority) { conditions.push(`t.priority = $${idx++}`); values.push(filters.priority); }
    if (filters?.classroomId) { conditions.push(`t."classroomId" = $${idx++}`); values.push(filters.classroomId); }
    if (filters?.assignedToId) { conditions.push(`t."assignedToId" = $${idx++}`); values.push(filters.assignedToId); }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = filters?.limit ? `LIMIT ${filters.limit}` : '';

    return this.db.queryMany(
      `SELECT ${ticketColumns} ${ticketFrom} ${where} ORDER BY t."createdAt" DESC ${limit}`,
      values,
    );
  }

  findByUser(userId: string) {
    return this.db.queryMany(
      `SELECT ${ticketColumns} ${ticketFrom} WHERE t."userId" = $1 ORDER BY t."createdAt" DESC`,
      [userId],
    );
  }

  async findOne(id: string) {
    const ticket = await this.db.queryOne(
      `SELECT ${ticketColumns} ${ticketFrom} WHERE t.id = $1`,
      [id],
    );
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return ticket;
  }

  create(data: { title: string; description: string; priority?: string; userId: string; assetId: string; classroomId: string; photoUrl?: string }) {
    return this.db.queryOne(
      `INSERT INTO "Ticket" (title, description, priority, "userId", "assetId", "classroomId", "photoUrl")
       VALUES ($1, $2, $3::"Priority", $4, $5, $6, $7) RETURNING *`,
      [data.title, data.description, data.priority || 'MEDIUM', data.userId, data.assetId, data.classroomId, data.photoUrl || null],
    );
  }

  update(id: string, data: { title?: string; description?: string; priority?: string; status?: string; assignedToId?: string; resolutionNote?: string; photoUrl?: string }) {
    const sets: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.title !== undefined) { sets.push(`title = $${idx++}`); values.push(data.title); }
    if (data.description !== undefined) { sets.push(`description = $${idx++}`); values.push(data.description); }
    if (data.priority !== undefined) { sets.push(`priority = $${idx++}::"Priority"`); values.push(data.priority); }
    if (data.status !== undefined) {
      sets.push(`status = $${idx++}::"TicketStatus"`);
      values.push(data.status);
      if (data.status === 'RESOLVED') {
        sets.push(`"resolvedAt" = $${idx++}`);
        values.push(new Date());
      }
    }
    if (data.assignedToId !== undefined) { sets.push(`"assignedToId" = $${idx++}`); values.push(data.assignedToId); }
    if (data.resolutionNote !== undefined) { sets.push(`"resolutionNote" = $${idx++}`); values.push(data.resolutionNote); }
    if (data.photoUrl !== undefined) { sets.push(`"photoUrl" = $${idx++}`); values.push(data.photoUrl); }

    if (sets.length === 0) return this.findOne(id);

    values.push(id);
    return this.db.queryOne(
      `UPDATE "Ticket" SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
  }

  remove(id: string) {
    return this.db.queryOne('DELETE FROM "Ticket" WHERE id = $1 RETURNING id', [id]);
  }
}
