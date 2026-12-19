import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  check() {
    return { status: 'ok' };
  }

  @Get('stats')
  async stats() {
    const [classrooms, assets, tickets, buildings] = await Promise.all([
      this.db.count('SELECT COUNT(*) FROM "Classroom"'),
      this.db.count('SELECT COUNT(*) FROM "Asset"'),
      this.db.count('SELECT COUNT(*) FROM "Ticket"'),
      this.db.count('SELECT COUNT(*) FROM "Building"'),
    ]);
    return { classrooms, assets, tickets, buildings };
  }
}
