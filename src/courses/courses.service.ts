import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-courses.dto';
import { UpdateCourseDto } from './dto/update-courses.dto';
import { ListCourseDto } from './dto/list-courses.dto';

@Injectable()
export class CourseService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCourseDto) {
    return this.prisma.course.create({ data: dto });
  }

  findAll(query: ListCourseDto = new ListCourseDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.course.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.course.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateCourseDto) {
    return this.prisma.course.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.course.delete({ where: { id } });
  }
}
