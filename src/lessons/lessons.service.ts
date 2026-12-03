import { AccessService } from '../mobile/access.service';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLessonDto } from './dto/create-lessons.dto';
import { UpdateLessonDto } from './dto/update-lessons.dto';
import { ListLessonDto } from './dto/list-lessons.dto';

@Injectable()
export class LessonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  create(dto: CreateLessonDto) {
    return this.prisma.lesson.create({ data: dto });
  }

  async findAll(query: ListLessonDto = new ListLessonDto(), userId?: number) {
    const { skip, take, ...where } = query;
    const lessons = await this.prisma.lesson.findMany({
      where,
      skip,
      take,
      orderBy: [{ moduleId: 'asc' }, { order: 'asc' }],
      include: { module: true },
    });
    const allowed = new Map<number, boolean>();
    for (const lesson of lessons) {
      if (userId !== undefined && !allowed.has(lesson.module.courseId))
        allowed.set(
          lesson.module.courseId,
          await this.access.canAccess(userId, lesson.module.courseId),
        );
    }
    return lessons.map(({ module, ...lesson }) => ({
      ...lesson,
      contentUrl:
        userId === undefined || allowed.get(module.courseId)
          ? lesson.contentUrl
          : '',
    }));
  }

  async findOne(id: number, userId?: number) {
    const { module, ...lesson } = await this.prisma.lesson.findUniqueOrThrow({
      where: { id },
      include: { module: true },
    });
    if (userId !== undefined)
      await this.access.requireCourse(userId, module.courseId);
    return lesson;
  }

  update(id: number, dto: UpdateLessonDto) {
    return this.prisma.lesson.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.lesson.delete({ where: { id } });
  }
}
