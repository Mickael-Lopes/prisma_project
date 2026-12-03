import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Kafka, Consumer, Producer, logLevel } from 'kafkajs';
import { PrismaService } from '../prisma/prisma.service';
import type { Prisma } from '../generated/prisma/client';

type PushResult = { status: string; id?: string; details?: { error?: string } };
type PushResponse = { data?: PushResult };
const topic = process.env.KAFKA_WELCOME_TOPIC || 'user.registered';
const courseTopic = process.env.KAFKA_COURSE_TOPIC || 'course.created';

@Injectable()
export class WelcomeWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WelcomeWorker.name);
  private producer?: Producer;
  private consumer?: Consumer;
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = false;
  private work?: Promise<void>;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    if (!process.env.KAFKA_BROKERS) return;
    this.schedule(0);
  }
  private schedule(delay: number) {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      this.work = this.tick()
        .catch(() =>
          this.logger.warn(
            'Falha no processamento de boas-vindas. Nova tentativa agendada.',
          ),
        )
        .finally(() => this.schedule(5000));
    }, delay);
    this.timer.unref();
  }
  private async connect() {
    const kafka = new Kafka({
      clientId: 'lumina-welcome',
      brokers: process.env.KAFKA_BROKERS!.split(','),
      logLevel: logLevel.ERROR,
      connectionTimeout: 3000,
      requestTimeout: 5000,
      retry: { retries: 2 },
      ssl: process.env.KAFKA_SSL === 'true',
      ...(process.env.KAFKA_USERNAME
        ? {
            sasl: {
              mechanism: 'plain' as const,
              username: process.env.KAFKA_USERNAME,
              password: process.env.KAFKA_PASSWORD || '',
            },
          }
        : {}),
    });
    const admin = kafka.admin();
    try {
      await admin.connect();
      await admin.createTopics({
        topics: [{ topic }, { topic: `${topic}.dlq` }, { topic: courseTopic }],
      });
    } finally {
      await admin.disconnect();
    }
    const producer = kafka.producer();
    const consumer = kafka.consumer({
      groupId: process.env.KAFKA_WELCOME_GROUP || 'lumina-welcome-v1',
      sessionTimeout: 30000,
    });
    try {
      await producer.connect();
      await consumer.connect();
      await consumer.subscribe({ topic, fromBeginning: true });
      await consumer.run({
        eachMessage: async ({ message }) => {
          let event: { id: string; userId: number };
          try {
            const parsed: unknown = JSON.parse(
              message.value?.toString() || 'null',
            );
            if (
              !parsed ||
              typeof parsed !== 'object' ||
              !('id' in parsed) ||
              typeof parsed.id !== 'string' ||
              !('userId' in parsed) ||
              !Number.isSafeInteger(parsed.userId) ||
              Number(parsed.userId) < 1
            )
              throw new Error('Evento inválido');
            event = parsed as typeof event;
          } catch {
            await producer.send({
              topic: `${topic}.dlq`,
              messages: [{ value: message.value, key: message.key }],
            });
            return;
          }
          if (
            !(await this.prisma.user.findUnique({
              where: { id: event.userId },
            }))
          )
            return;
          await this.prisma.welcomeNotification.upsert({
            where: { userId: event.userId },
            create: { userId: event.userId, eventId: event.id },
            update: {},
          });
          this.logger.log(
            `Evento consumido. Boas-vindas criada (usuário ${event.userId})`,
          );
        },
      });
      this.producer = producer;
      this.consumer = consumer;
    } catch (error) {
      await Promise.allSettled([producer.disconnect(), consumer.disconnect()]);
      throw error;
    }
  }
  private async tick() {
    if (!this.producer) await this.connect();
    await this.prisma.$transaction(
      async (tx) => {
        // All API instances share the lock, including during network requests.
        const [lock] = await tx.$queryRaw<
          { locked: boolean }[]
        >`SELECT pg_try_advisory_xact_lock(241124, 0) AS locked`;
        if (!lock.locked) return;
        const events = await tx.outboxEvent.findMany({
          where: { publishedAt: null, nextAttemptAt: { lte: new Date() } },
          orderBy: { createdAt: 'asc' },
          take: 5,
        });
        for (const event of events) {
          try {
            const message = this.toMessage(event);
            await this.producer!.send({
              topic: message.topic,
              messages: [{ key: message.key, value: message.value }],
            });
            await tx.outboxEvent.update({
              where: { id: event.id },
              data: { publishedAt: new Date() },
            });
            this.logger.log(
              `Evento publicado em ${message.topic} (${message.label})`,
            );
          } catch {
            await tx.outboxEvent.update({
              where: { id: event.id },
              data: {
                attempts: { increment: 1 },
                nextAttemptAt: this.retryAt(event.attempts),
              },
            });
          }
        }
        await this.sendPending(tx);
        await this.checkReceipts(tx);
      },
      { timeout: 55000 },
    );
  }
  private toMessage(event: {
    id: string;
    type: string;
    userId: number | null;
    payload: Prisma.JsonValue;
  }) {
    if (event.type === 'course.created') {
      const payload = event.payload as { courseId: number };
      return {
        topic: courseTopic,
        key: String(payload.courseId),
        value: JSON.stringify({
          id: event.id,
          type: event.type,
          version: 1,
          ...payload,
        }),
        label: `curso ${payload.courseId}`,
      };
    }
    if (event.type !== 'user.registered' || event.userId === null)
      throw new Error(`Evento de outbox inválido: ${event.type}`);
    return {
      topic,
      key: String(event.userId),
      value: JSON.stringify({ id: event.id, userId: event.userId, version: 1 }),
      label: `usuário ${event.userId}`,
    };
  }
  private retryAt(attempts: number) {
    return new Date(
      Date.now() + Math.min(3600000, 10000 * 2 ** Math.min(attempts, 9)),
    );
  }
  private async pushRequest<T>(endpoint: string, body: unknown): Promise<T> {
    const response = await fetch(
      `https://exp.host/--/api/v2/push/${endpoint}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.EXPO_ACCESS_TOKEN
            ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` }
            : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!response.ok) throw new Error('Expo Push indisponível');
    return response.json() as Promise<T>;
  }
  private async sendPending(tx: Prisma.TransactionClient) {
    const pending = await tx.welcomeNotification.findMany({
      where: {
        sentAt: null,
        user: { pushDevices: { some: {} } },
        attempts: { lt: 10 },
        nextAttemptAt: { lte: new Date() },
      },
      include: {
        user: {
          include: { pushDevices: { orderBy: { updatedAt: 'desc' }, take: 1 } },
        },
      },
      take: 2,
    });
    for (const notification of pending) {
      const device = notification.user.pushDevices[0];
      if (!device) continue;
      try {
        const result = await this.pushRequest<PushResponse>('send', {
          to: device.token,
          title: 'Boas-vindas à Lumina!',
          body: `${notification.user.name || 'Olá'}, seu próximo aprendizado começa aqui.`,
          sound: 'default',
          channelId: 'default',
          data: { eventId: notification.eventId },
        });
        if (result.data?.details?.error === 'DeviceNotRegistered')
          await tx.pushDevice.deleteMany({ where: { token: device.token } });
        if (result.data?.status !== 'ok' || !result.data.id)
          throw new Error('Push rejeitado');
        await tx.welcomeNotification.update({
          where: { userId: notification.userId },
          data: { sentAt: new Date(), ticketId: result.data.id },
        });
      } catch {
        await tx.welcomeNotification.update({
          where: { userId: notification.userId },
          data: {
            attempts: { increment: 1 },
            nextAttemptAt: this.retryAt(notification.attempts),
          },
        });
      }
    }
  }
  private async checkReceipts(tx: Prisma.TransactionClient) {
    const pending = await tx.welcomeNotification.findMany({
      where: {
        ticketId: { not: null },
        receiptAt: null,
        sentAt: { lte: new Date(Date.now() - 900000) },
      },
      take: 5,
    });
    if (!pending.length) return;
    const result = await this.pushRequest<{ data: Record<string, PushResult> }>(
      'getReceipts',
      { ids: pending.map((item) => item.ticketId) },
    );
    for (const notification of pending) {
      const receipt = result.data?.[notification.ticketId!];
      if (!receipt) continue;
      await tx.welcomeNotification.update({
        where: { userId: notification.userId },
        data:
          receipt.status === 'ok'
            ? { receiptAt: new Date() }
            : {
                sentAt: null,
                ticketId: null,
                attempts: { increment: 1 },
                nextAttemptAt: this.retryAt(notification.attempts),
              },
      });
    }
  }
  async onModuleDestroy() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.work;
    await Promise.allSettled([
      this.consumer?.disconnect(),
      this.producer?.disconnect(),
    ]);
  }
}
