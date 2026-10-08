import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEnrollmentDto } from './dto/create-enrollments.dto';
import { UpdateEnrollmentDto } from './dto/update-enrollments.dto';
import { ListEnrollmentDto } from './dto/list-enrollments.dto';
import { validateDateRange } from '../common/validate-date-range';

@Injectable()
export class EnrollmentService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateEnrollmentDto) {
    validateDateRange(dto.enrolledAt ?? new Date(), dto.completedAt);
    return this.prisma.enrollment.create({ data: dto });
  }

  findAll(query: ListEnrollmentDto = new ListEnrollmentDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.enrollment.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.enrollment.findUniqueOrThrow({ where: { id } });
  }

  async update(id: number, dto: UpdateEnrollmentDto) {
    const current = await this.findOne(id);
    validateDateRange(
      dto.enrolledAt ?? current.enrolledAt,
      dto.completedAt === undefined ? current.completedAt : dto.completedAt,
    );
    return this.prisma.enrollment.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.enrollment.delete({ where: { id } });
  }
}
