import 'dotenv/config';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('DATABASE_URL não definida');
    // Em algumas versões é "connectionString" em vez de "url".
    const schema = new URL(databaseUrl).searchParams.get('schema') ?? 'public';
    const adapter = new PrismaPg({ connectionString: databaseUrl }, { schema });
    super({ adapter });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
