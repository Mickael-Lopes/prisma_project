import {
  Controller,
  ForbiddenException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { PositiveIntPipe } from '../common/positive-int.pipe';
import { AccessService } from '../mobile/access.service';

type SessionRequest = { user: { userId: number } };

@ApiTags('learning')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('learning')
export class LearningController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  @Post('courses/:courseId/enroll')
  @ApiOperation({
    summary: 'Matricular a conta autenticada em um curso (ADMIN ou USER)',
  })
  async enroll(
    @Req() req: SessionRequest,
    @Param('courseId', PositiveIntPipe) courseId: number,
  ) {
    return this.access.enroll(req.user.userId, courseId);
  }

  @Post('lessons/:lessonId/complete')
  @ApiOperation({
    summary: 'Concluir uma aula da própria matrícula (ADMIN ou USER)',
  })
  complete(
    @Req() req: SessionRequest,
    @Param('lessonId', PositiveIntPipe) lessonId: number,
  ) {
    const userId = req.user.userId;
    return this.prisma.$transaction(async (tx) => {
      const lesson = await tx.lesson.findUniqueOrThrow({
        where: { id: lessonId },
        include: { module: true },
      });
      const courseId = lesson.module.courseId;
      await this.access.requireCourse(userId, courseId);
      const enrollment = await tx.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });
      if (!enrollment)
        throw new ForbiddenException(
          'Matricule-se no curso antes de concluir uma aula.',
        );
      const progress = await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: {
          userId,
          lessonId,
          status: 'COMPLETED',
          completedAt: new Date(),
        },
        update: { status: 'COMPLETED', completedAt: new Date() },
      });
      const remaining = await tx.lesson.count({
        where: {
          module: { courseId },
          progress: { none: { userId, status: 'COMPLETED' } },
        },
      });
      if (!remaining)
        await tx.enrollment.update({
          where: { id: enrollment.id },
          data: { completedAt: new Date() },
        });
      return progress;
    });
  }

  @Post('courses/:courseId/certificate')
  @ApiOperation({
    summary:
      'Emitir certificado próprio após concluir todas as aulas (ADMIN ou USER)',
  })
  certificate(
    @Req() req: SessionRequest,
    @Param('courseId', PositiveIntPipe) courseId: number,
  ) {
    const userId = req.user.userId;
    return this.prisma.$transaction(async (tx) => {
      await tx.course.findUniqueOrThrow({ where: { id: courseId } });
      const enrollment = await tx.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });
      if (!enrollment)
        throw new ForbiddenException(
          'É necessário estar matriculado no curso.',
        );
      const total = await tx.lesson.count({ where: { module: { courseId } } });
      const remaining = await tx.lesson.count({
        where: {
          module: { courseId },
          progress: { none: { userId, status: 'COMPLETED' } },
        },
      });
      if (!total || remaining)
        throw new ForbiddenException(
          'Conclua todas as aulas antes de emitir o certificado.',
        );
      const existing = await tx.certificate.findFirst({
        where: { userId, courseId },
      });
      return existing ?? tx.certificate.create({ data: { userId, courseId } });
    });
  }
}
