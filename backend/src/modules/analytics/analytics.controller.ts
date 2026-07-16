import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.TECHNICIAN)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('kpis')
  getKpis() {
    return this.analyticsService.getKpis();
  }

  @Get('trends')
  getTrends(@Query('days') days?: string) {
    return this.analyticsService.getTrends(days ? parseInt(days, 10) : 30);
  }

  @Get('predictions')
  getPredictions() {
    return this.analyticsService.getPredictions();
  }

  @Get('top-assets')
  getTopAssets(@Query('limit') limit?: string) {
    return this.analyticsService.getTopAssets(limit ? parseInt(limit, 10) : 10);
  }
}
