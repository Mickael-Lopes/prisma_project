import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLessonProgressDto } from './dto/create-lesson-progress.dto';
import { UpdateLessonProgressDto } from './dto/update-lesson-progress.dto';
import { ListLessonProgressDto } from './dto/list-lesson-progress.dto';
import { progressData } from '../common/progress-data';

@Injectable()
export class LessonProgressService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateLessonProgressDto) {
    return this.prisma.lessonProgress.create({ data: progressData(dto) });
  }

  findAll(query: ListLessonProgressDto = new ListLessonProgressDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.lessonProgress.findMany({
      where,
      skip,
      take,
      orderBy: [{ userId: 'asc' }, { lessonId: 'asc' }],
    });
  }

  findOne(userId: number, lessonId: number) {
    return this.prisma.lessonProgress.findUniqueOrThrow({
      where: { userId_lessonId: { userId, lessonId } },
    });
  }

  async update(userId: number, lessonId: number, dto: UpdateLessonProgressDto) {
    const current = await this.findOne(userId, lessonId);
    const completedAt =
      dto.status === 'IN_PROGRESS' && dto.completedAt === undefined
        ? null
        : dto.completedAt === undefined
          ? current.completedAt
          : dto.completedAt;
    return this.prisma.lessonProgress.update({
      where: { userId_lessonId: { userId, lessonId } },
      data: progressData({
        ...dto,
        status: dto.status ?? current.status,
        completedAt,
      }),
    });
  }

  remove(userId: number, lessonId: number) {
    return this.prisma.lessonProgress.delete({
      where: { userId_lessonId: { userId, lessonId } },
    });
  }
}
