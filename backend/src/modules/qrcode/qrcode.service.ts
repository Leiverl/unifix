import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as QRCode from 'qrcode';

@Injectable()
export class QrcodeService {
  constructor(private db: DatabaseService) {}

  async generateForClassroom(classroomId: string): Promise<string> {
    const classroom = await this.db.queryOne('SELECT id, "qrCode" FROM "Classroom" WHERE id = $1', [classroomId]);
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/report?classroom=${classroom.id}&qr=${classroom.qrCode}`;
    return QRCode.toDataURL(url, { width: 300, margin: 2 });
  }

  async getQrCodeData(classroomId: string): Promise<{ qrDataUrl: string; classroom: any }> {
    const classroom = await this.db.queryOne(
      `SELECT c.*, json_build_object('id', b.id, 'name', b.name, 'code', b.code, 'floors', b.floors) as building
       FROM "Classroom" c JOIN "Building" b ON b.id = c."buildingId" WHERE c.id = $1`,
      [classroomId],
    );
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const qrDataUrl = await this.generateForClassroom(classroomId);
    return { qrDataUrl, classroom };
  }
}
