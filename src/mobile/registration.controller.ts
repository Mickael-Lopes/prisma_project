import { Body, Controller, Logger, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './mobile.dto';

@ApiTags('auth')
@Controller('auth')
export class RegistrationController {
  private readonly logger = new Logger(RegistrationController.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    const password = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { name: dto.name, email: dto.email, password, profile: 'USER' },
      });
      await tx.outboxEvent.create({ data: { userId: created.id } });
      return created;
    });
    this.logger.log(
      `Usuário ${user.id} cadastrado. Evento de boas-vindas gravado.`,
    );
    return { access_token: this.jwt.sign({ sub: user.id, email: user.email }) };
  }
}
