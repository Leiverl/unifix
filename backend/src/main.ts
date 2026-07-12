import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import * as compression from 'compression';
import { GlobalExceptionFilter } from './filters/global-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);

  // Global exception filter: hide stack traces in production
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Security: Helmet headers (XSS, clickjacking, etc.)
  app.use(helmet());

  // Performance: Gzip compression
  app.use(compression());

  // CORS: whitelist origins (production-ready)
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix('api');

  // Validation: DTO validation with whitelist + transform
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  // Rate limiting: configured via ThrottlerModule in app.module.ts

  // Swagger: interactive API docs at /api/docs
  const config = new DocumentBuilder()
    .setTitle('UniFix TI API')
    .setDescription('Sistema de gestión de incidentes — Facultad de Ingeniería Civil UTMACH')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Autenticación y registro')
    .addTag('tickets', 'Gestión de incidentes')
    .addTag('analytics', 'Dashboard analítico y predicciones')
    .addTag('buildings', 'Edificios')
    .addTag('classrooms', 'Aulas y laboratorios')
    .addTag('assets', 'Activos fijos')
    .addTag('gamification', 'Leaderboard y puntos')
    .addTag('notifications', 'Notificaciones')
    .addTag('qrcode', 'Códigos QR')
    .addTag('ai-classifier', 'Clasificador NLP de incidentes')
    .addTag('users', 'Gestión de usuarios')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`UniFix TI Backend running on port ${port}`);
  logger.log(`Swagger docs: http://localhost:${port}/api/docs`);
}
bootstrap();
