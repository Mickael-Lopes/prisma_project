import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLessonDto } from './dto/create-lessons.dto';
import { UpdateLessonDto } from './dto/update-lessons.dto';
import { ListLessonDto } from './dto/list-lessons.dto';

@Injectable()
export class LessonService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateLessonDto) {
    return this.prisma.lesson.create({ data: dto });
  }

  findAll(query: ListLessonDto = new ListLessonDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.lesson.findMany({
      where,
      skip,
      take,
      orderBy: [{ moduleId: 'asc' }, { order: 'asc' }],
    });
  }

  findOne(id: number) {
    return this.prisma.lesson.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateLessonDto) {
    return this.prisma.lesson.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.lesson.delete({ where: { id } });
  }
}
