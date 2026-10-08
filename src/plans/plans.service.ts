import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto } from './dto/create-plans.dto';
import { UpdatePlanDto } from './dto/update-plans.dto';
import { ListPlanDto } from './dto/list-plans.dto';

@Injectable()
export class PlanService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePlanDto) {
    return this.prisma.plan.create({ data: dto });
  }

  findAll(query: ListPlanDto = new ListPlanDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.plan.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.plan.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdatePlanDto) {
    return this.prisma.plan.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.plan.delete({ where: { id } });
  }
}
