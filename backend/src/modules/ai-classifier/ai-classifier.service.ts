import { Injectable } from '@nestjs/common';
const natural = require('natural');

const tokenizer = new natural.WordTokenizer();

const assetKeywords: Record<string, string[]> = {
  COMPUTER: ['computador', 'pc', 'cpu', 'monitor', 'pantalla', 'teclado', 'mouse', 'ratón', 'puerto usb', 'usb', 'disco', 'disco duro', 'ram', 'memoria', 'procesador', 'gabinete', 'fuente de poder', 'ventilador'],
  PROJECTOR: ['proyector', 'proyectar', 'video beam', 'hdmi', 'vga', 'imagen borrosa', 'enfoque', 'lámpara'],
  CHAIR: ['silla', 'asiento', 'pata', 'respaldo', 'rueda', 'brazo', 'reposabrazos'],
  DESK: ['escritorio', 'mesa', 'superficie', 'cajón', 'cajonera'],
  BOARD: ['pizarra', 'pizarrón', 'marcador', 'borrador', 'acrílico', 'tiza'],
  TABLE: ['mesa', 'banco', 'tablero', 'superficie'],
  EQUIPMENT: ['equipo', 'herramienta', 'instrumento', 'dispositivo', 'medidor'],
  OTHER: ['otro', 'general', 'variado'],
};

const priorityKeywords: Record<string, string[]> = {
  CRITICAL: ['emergencia', 'incendio', 'corto circuito', 'humo', 'fuego', 'descarga', 'accidente', 'lesión', 'herido', 'riesgo'],
  HIGH: ['urgente', 'no funciona', 'roto', 'dañado', 'inservible', 'sin uso', 'averiado', 'grave', 'importante'],
  MEDIUM: ['falla', 'problema', 'error', 'mal estado', 'desgaste', 'ruido', 'lento', 'intermitente'],
  LOW: ['mantenimiento', 'revisión', 'ajuste', 'calibración', 'cosmético', 'estético', 'menor', 'leve'],
};

@Injectable()
export class AiClassifierService {
  classify(text: string) {
    const tokens = tokenizer.tokenize(text.toLowerCase()) || [];

    let detectedAssetType = 'OTHER';
    let maxAssetScore = 0;

    for (const [type, keywords] of Object.entries(assetKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        const keywordTokens = tokenizer.tokenize(keyword) || [keyword];
        const matchCount = keywordTokens.filter((kt: string) => tokens.some((t: string) => t.includes(kt) || kt.includes(t))).length;
        if (matchCount === keywordTokens.length) score += 1;
      }
      if (score > maxAssetScore) {
        maxAssetScore = score;
        detectedAssetType = type;
      }
    }

    let detectedPriority = 'MEDIUM';
    let maxPriorityScore = 0;

    for (const [priority, keywords] of Object.entries(priorityKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        const keywordTokens = tokenizer.tokenize(keyword) || [keyword];
        const matchCount = keywordTokens.filter((kt: string) => tokens.some((t: string) => t.includes(kt) || kt.includes(t))).length;
        if (matchCount === keywordTokens.length) score += 1;
      }
      if (score > maxPriorityScore) {
        maxPriorityScore = score;
        detectedPriority = priority;
      }
    }

    return {
      text,
      tokens,
      detectedAssetType,
      confidence: maxAssetScore > 0 ? Math.min(maxAssetScore / 3, 1) : 0.1,
      detectedPriority,
      priorityConfidence: maxPriorityScore > 0 ? Math.min(maxPriorityScore / 3, 1) : 0.3,
    };
  }
}
