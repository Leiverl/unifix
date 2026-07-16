import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { BuildingsModule } from './modules/buildings/buildings.module';
import { ClassroomsModule } from './modules/classrooms/classrooms.module';
import { AssetsModule } from './modules/assets/assets.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { AiClassifierModule } from './modules/ai-classifier/ai-classifier.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { QrcodeModule } from './modules/qrcode/qrcode.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    // Rate limiting: 100 requests per 60 seconds per IP
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),
    DatabaseModule,
    AuthModule,
    UsersModule,
    BuildingsModule,
    ClassroomsModule,
    AssetsModule,
    TicketsModule,
    AiClassifierModule,
    AnalyticsModule,
    GamificationModule,
    NotificationsModule,
    QrcodeModule,
    HealthModule,
  ],
})
export class AppModule {}
