import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../../database/database.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

function parseBadges(value: string) {
  try { return JSON.parse(value || '[]'); } catch { return []; }
}

@Injectable()
export class AuthService {
  constructor(
    private db: DatabaseService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.db.queryOne('SELECT id FROM "User" WHERE email = $1', [dto.email]);
    if (existing) throw new ConflictException('El email ya está registrado');

    const hashed = await bcrypt.hash(dto.password, 10);
    const user = await this.db.queryOne(
      `INSERT INTO "User" (email, password, name) VALUES ($1, $2, $3) RETURNING *`,
      [dto.email, hashed, dto.name],
    );

    const token = this.jwtService.sign({ sub: user.id, email: user.email });
    const { password, ...userWithoutPassword } = user;
    return { user: { ...userWithoutPassword, badges: parseBadges(userWithoutPassword.badges) }, token };
  }

  async login(dto: LoginDto) {
    const user = await this.db.queryOne('SELECT * FROM "User" WHERE email = $1', [dto.email]);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Credenciales inválidas');
    if (!user.isActive) throw new UnauthorizedException('Usuario desactivado');

    const token = this.jwtService.sign({ sub: user.id, email: user.email });
    const { password, ...userWithoutPassword } = user;
    return { user: { ...userWithoutPassword, badges: parseBadges(userWithoutPassword.badges) }, token };
  }
}
