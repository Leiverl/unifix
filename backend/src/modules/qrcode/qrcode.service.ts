import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as QRCode from 'qrcode';

@Injectable()
export class QrcodeService {
  constructor(private prisma: PrismaService) {}

  async generateForClassroom(classroomId: string): Promise<string> {
    const classroom = await this.prisma.classroom.findUnique({ where: { id: classroomId } });
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/report?classroom=${classroom.id}&qr=${classroom.qrCode}`;
    return QRCode.toDataURL(url, { width: 300, margin: 2 });
  }

  async getQrCodeData(classroomId: string): Promise<{ qrDataUrl: string; classroom: any }> {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id: classroomId },
      include: { building: true },
    });
    if (!classroom) throw new NotFoundException('Aula no encontrada');

    const qrDataUrl = await this.generateForClassroom(classroomId);
    return { qrDataUrl, classroom };
  }
}
