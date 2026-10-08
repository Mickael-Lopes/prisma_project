import 'dotenv/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET não definida');

    super({
      // Extrai o token do cabeçalho de autorização como Bearer Token
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  // Se o token for válido, o NestJS anexa este retorno ao objeto da requisição (req.user)
  async validate({ sub }: { sub: number }) {
    const user = await this.prisma.user.findUnique({
      where: { id: sub }, select: { id: true, email: true, name: true, profile: true },
    });
    if (!user) throw new UnauthorizedException('Usuário não encontrado.');
    return { userId: user.id, email: user.email, name: user.name, profile: user.profile };
  }
}
