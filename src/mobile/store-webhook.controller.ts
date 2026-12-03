import {
  Body,
  Controller,
  Headers,
  Post,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { AccessService } from './access.service';
import { PrismaService } from '../prisma/prisma.service';
type StoreEvent = {
  event?: {
    type?: string;
    app_user_id?: string;
    transferred_from?: string[];
    transferred_to?: string[];
  };
};

@Controller('webhooks/revenuecat')
export class StoreWebhookController {
  constructor(
    private readonly access: AccessService,
    private readonly prisma: PrismaService,
  ) {}
  @Post()
  async receive(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: StoreEvent,
  ) {
    const expected = process.env.REVENUECAT_WEBHOOK_AUTH;
    if (
      !expected ||
      !authorization ||
      Buffer.byteLength(expected) !== Buffer.byteLength(authorization) ||
      !timingSafeEqual(Buffer.from(expected), Buffer.from(authorization))
    )
      throw new UnauthorizedException();
    if (body.event?.type === 'TEST') return { received: true };
    if (!body.event) throw new BadRequestException('Evento ausente.');
    const identities = [
      body.event.app_user_id,
      ...(body.event.transferred_from || []),
      ...(body.event.transferred_to || []),
    ];
    for (const identity of new Set(identities)) {
      if (!identity || !/^lumina-[1-9]\d*$/.test(identity)) continue;
      const userId = Number(identity.slice(7));
      if (
        Number.isSafeInteger(userId) &&
        (await this.prisma.user.findUnique({ where: { id: userId } }))
      )
        await this.access.sync(userId);
    }
    return { received: true };
  }
}
