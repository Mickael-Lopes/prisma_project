import {
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

type SubscriberResponse = {
  subscriber: {
    entitlements: Record<
      string,
      { expires_date: string | null; product_identifier: string }
    >;
    subscriptions: Record<string, { is_sandbox: boolean }>;
  };
};

// Simulated payments (SIM- transactions) grant access only when explicitly enabled, e.g. for demos in Expo Go.
const simulatedPayments = () => process.env.ALLOW_SIMULATED_PAYMENTS === 'true';

@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async status(userId: number) {
    const simulated = simulatedPayments();
    const [store, subscription] = await Promise.all([
      this.prisma.storeAccess.findUnique({ where: { userId } }),
      this.prisma.subscription.findFirst({
        where: {
          userId,
          startsAt: { lte: new Date() },
          endsAt: { gt: new Date() },
          payments: {
            some: {
              ...(simulated
                ? {}
                : { NOT: { gatewayTransactionId: { startsWith: 'SIM-' } } }),
              paidAt: { lte: new Date() },
              endsAt: { gt: new Date() },
            },
          },
        },
        orderBy: { endsAt: 'desc' },
      }),
    ]);
    const expiresAt =
      [store?.expiresAt, subscription?.endsAt]
        .filter((date): date is Date => !!date)
        .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
    return {
      active: !!expiresAt && expiresAt > new Date(),
      expiresAt,
      configured: !!process.env.REVENUECAT_SECRET_KEY,
      simulated,
    };
  }

  plans() {
    return this.prisma.plan.findMany({ orderBy: { price: 'asc' } });
  }

  async simulatedCheckout(userId: number, planId: number, method: string) {
    if (!simulatedPayments())
      throw new ForbiddenException('Pagamento simulado desativado.');
    const current = await this.status(userId);
    if (current.active) return current;
    const plan = await this.prisma.plan.findUniqueOrThrow({
      where: { id: planId },
    });
    const startsAt = new Date();
    const endsAt = new Date(startsAt);
    endsAt.setMonth(endsAt.getMonth() + plan.durationMonths);
    await this.prisma.subscription.create({
      data: {
        userId,
        planId,
        startsAt,
        endsAt,
        payments: {
          create: {
            amount: plan.price,
            paidAt: startsAt,
            method,
            gatewayTransactionId: `SIM-${randomUUID()}`,
            endsAt,
          },
        },
      },
    });
    return this.status(userId);
  }

  async sync(userId: number) {
    const key = process.env.REVENUECAT_SECRET_KEY;
    if (!key)
      throw new ServiceUnavailableException(
        'Serviço de compras ainda não configurado.',
      );
    // A database advisory lock keeps concurrent webhook and client refreshes ordered across API instances.
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(241124, ${userId})`;
        const response = await fetch(
          `https://api.revenuecat.com/v1/subscribers/lumina-${userId}`,
          {
            headers: { Authorization: `Bearer ${key}` },
            signal: AbortSignal.timeout(8000),
          },
        ).catch(() => {
          throw new ServiceUnavailableException(
            'Não foi possível verificar a compra. Tente restaurar novamente.',
          );
        });
        if (!response.ok)
          throw new ServiceUnavailableException(
            'A loja ainda não confirmou a compra. Tente novamente.',
          );
        const body = (await response.json()) as SubscriberResponse;
        if (!body.subscriber?.entitlements || !body.subscriber.subscriptions)
          throw new ServiceUnavailableException(
            'Resposta inválida do serviço de compras.',
          );
        const entitlement =
          body.subscriber.entitlements[
            process.env.REVENUECAT_ENTITLEMENT || 'lumina'
          ];
        const sandbox =
          entitlement &&
          body.subscriber.subscriptions[entitlement.product_identifier]
            ?.is_sandbox;
        const allowed =
          !sandbox || process.env.REVENUECAT_ALLOW_SANDBOX === 'true';
        const expiresAt =
          entitlement?.expires_date && allowed
            ? new Date(entitlement.expires_date)
            : null;
        if (expiresAt && Number.isNaN(expiresAt.getTime()))
          throw new ServiceUnavailableException('Data de assinatura inválida.');
        const data = {
          expiresAt,
          productId: entitlement?.product_identifier ?? null,
          verifiedAt: new Date(),
        };
        await tx.storeAccess.upsert({
          where: { userId },
          create: { userId, ...data },
          update: data,
        });
        return {
          active: !!expiresAt && expiresAt > new Date(),
          expiresAt,
          configured: true,
        };
      },
      { timeout: 12000 },
    );
  }

  async enroll(userId: number, courseId: number) {
    await this.prisma.course.findUniqueOrThrow({ where: { id: courseId } });
    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) return existing;
    if (!(await this.status(userId)).active)
      throw new HttpException(
        'Escolha uma assinatura para se matricular.',
        402,
      );
    return this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: { userId, courseId, requiresSubscription: true },
      update: {},
    });
  }

  async canAccess(userId: number, courseId: number) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    return (
      !!enrollment &&
      (!enrollment.requiresSubscription || (await this.status(userId)).active)
    );
  }
  async requireCourse(userId: number, courseId: number) {
    if (!(await this.canAccess(userId, courseId)))
      throw new ForbiddenException(
        'Matricule-se e mantenha sua assinatura ativa para acessar a aula.',
      );
  }
}
