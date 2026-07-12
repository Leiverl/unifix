import { Module } from '@nestjs/common';
import { AiClassifierController } from './ai-classifier.controller';
import { AiClassifierService } from './ai-classifier.service';

@Module({
  controllers: [AiClassifierController],
  providers: [AiClassifierService],
})
export class AiClassifierModule {}
