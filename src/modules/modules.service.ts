import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseModuleDto } from './dto/create-modules.dto';
import { UpdateCourseModuleDto } from './dto/update-modules.dto';
import { ListCourseModuleDto } from './dto/list-modules.dto';

@Injectable()
export class CourseModuleService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCourseModuleDto) {
    return this.prisma.courseModule.create({ data: dto });
  }

  findAll(query: ListCourseModuleDto = new ListCourseModuleDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.courseModule.findMany({
      where,
      skip,
      take,
      orderBy: [{ courseId: 'asc' }, { order: 'asc' }],
    });
  }

  findOne(id: number) {
    return this.prisma.courseModule.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateCourseModuleDto) {
    return this.prisma.courseModule.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.courseModule.delete({ where: { id } });
  }
}
