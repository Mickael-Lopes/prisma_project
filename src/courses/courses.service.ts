import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-courses.dto';
import { UpdateCourseDto } from './dto/update-courses.dto';
import { ListCourseDto } from './dto/list-courses.dto';

@Injectable()
export class CourseService {
  constructor(private readonly prisma: PrismaService) {}

  // O evento course.created é gravado na mesma transação (outbox) e
  // publicado no Kafka pelo WelcomeWorker.
  create(dto: CreateCourseDto) {
    return this.prisma.$transaction(async (tx) => {
      const course = await tx.course.create({ data: dto });
      await tx.outboxEvent.create({
        data: {
          type: 'course.created',
          payload: {
            courseId: course.id,
            title: course.title,
            categoryId: course.categoryId,
            instructorId: course.instructorId,
            level: course.level,
            publishedAt: course.publishedAt.toISOString(),
          },
        },
      });
      return course;
    });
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
