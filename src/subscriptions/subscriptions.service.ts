import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSubscriptionDto } from './dto/create-subscriptions.dto';
import { UpdateSubscriptionDto } from './dto/update-subscriptions.dto';
import { ListSubscriptionDto } from './dto/list-subscriptions.dto';
import { validateDateRange } from '../common/validate-date-range';

@Injectable()
export class SubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateSubscriptionDto) {
    validateDateRange(dto.startsAt, dto.endsAt);
    return this.prisma.subscription.create({ data: dto });
  }

  findAll(query: ListSubscriptionDto = new ListSubscriptionDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.subscription.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.subscription.findUniqueOrThrow({ where: { id } });
  }

  async update(id: number, dto: UpdateSubscriptionDto) {
    const current = await this.findOne(id);
    validateDateRange(
      dto.startsAt ?? current.startsAt,
      dto.endsAt === undefined ? current.endsAt : dto.endsAt,
    );
    return this.prisma.subscription.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.subscription.delete({ where: { id } });
  }
}
