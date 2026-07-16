import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { QrcodeService } from './qrcode.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Response } from 'express';
import { Role } from '../../common/enums';

@Controller('qrcode')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.TECHNICIAN)
export class QrcodeController {
  constructor(private qrcodeService: QrcodeService) {}

  @Get(':classroomId')
  async getQrCode(@Param('classroomId') classroomId: string, @Res() res: Response) {
    const { qrDataUrl } = await this.qrcodeService.getQrCodeData(classroomId);
    const base64 = qrDataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `inline; filename="qr-${classroomId}.png"`);
    res.send(buffer);
  }
}
