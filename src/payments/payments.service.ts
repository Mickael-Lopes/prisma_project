import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payments.dto';
import { UpdatePaymentDto } from './dto/update-payments.dto';
import { ListPaymentDto } from './dto/list-payments.dto';
import { validateDateRange } from '../common/validate-date-range';

@Injectable()
export class PaymentService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePaymentDto) {
    validateDateRange(dto.paidAt ?? new Date(), dto.endsAt);
    return this.prisma.payment.create({ data: dto });
  }

  findAll(query: ListPaymentDto = new ListPaymentDto(), userId?: number) {
    const { skip, take, ...where } = query;
    return this.prisma.payment.findMany({
      where: {
        ...where,
        ...(userId === undefined ? {} : { subscription: { userId } }),
      },
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number, userId?: number) {
    return this.prisma.payment.findUniqueOrThrow({
      where: {
        id,
        ...(userId === undefined ? {} : { subscription: { userId } }),
      },
    });
  }

  async update(id: number, dto: UpdatePaymentDto) {
    const current = await this.findOne(id);
    validateDateRange(
      dto.paidAt ?? current.paidAt,
      dto.endsAt === undefined ? current.endsAt : dto.endsAt,
    );
    return this.prisma.payment.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.payment.delete({ where: { id } });
  }
}
