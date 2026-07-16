import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DatabaseService } from '../../../database/database.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private db: DatabaseService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'unifix-ti-jwt-secret-2026',
    });
  }

  async validate(payload: { sub: string; email: string }) {
    const user = await this.db.queryOne('SELECT * FROM "User" WHERE id = $1', [payload.sub]);
    if (!user || !user.isActive) throw new UnauthorizedException();
    const { password, ...result } = user;
    return result;
  }
}
