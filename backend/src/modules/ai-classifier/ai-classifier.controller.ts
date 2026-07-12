import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AiClassifierService } from './ai-classifier.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { IsString } from 'class-validator';

class ClassifyDto {
  @IsString()
  text: string;
}

@Controller('ai-classifier')
@UseGuards(JwtAuthGuard)
export class AiClassifierController {
  constructor(private aiClassifierService: AiClassifierService) {}

  @Post('classify')
  classify(@Body() dto: ClassifyDto) {
    return this.aiClassifierService.classify(dto.text);
  }
}
