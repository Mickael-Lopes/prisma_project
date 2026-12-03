import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { PositiveIntPipe } from '../common/positive-int.pipe';
import { CatalogDto, DeviceDto, SimulatedCheckoutDto } from './mobile.dto';
import type { StudentRequest } from './mobile.dto';
import { AccessService } from './access.service';

const lessonPreview = {
  id: true,
  title: true,
  order: true,
  contentType: true,
  durationMinutes: true,
} as const;

@ApiTags('mobile')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('mobile')
export class MobileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  @Get('courses')
  courses(@Query() query: CatalogDto) {
    return this.prisma.course.findMany({
      where: { title: { contains: query.search || '', mode: 'insensitive' } },
      orderBy: { id: 'asc' },
      skip: query.skip,
      take: query.take,
    });
  }
  @Get('tracks')
  tracks(@Query() query: CatalogDto) {
    return this.prisma.learningTrack.findMany({
      where: { title: { contains: query.search || '', mode: 'insensitive' } },
      orderBy: { id: 'asc' },
      skip: query.skip,
      take: query.take,
    });
  }
  @Get('tracks/:id')
  track(@Param('id', PositiveIntPipe) id: number) {
    return this.prisma.learningTrack.findUniqueOrThrow({
      where: { id },
      include: {
        courses: { orderBy: { order: 'asc' }, include: { course: true } },
      },
    });
  }
  @Get('courses/:id')
  async course(
    @Req() req: StudentRequest,
    @Param('id', PositiveIntPipe) id: number,
  ) {
    const userId = req.user.userId;
    const [course, enrollment, canAccess] = await Promise.all([
      this.prisma.course.findUniqueOrThrow({
        where: { id },
        include: {
          modules: {
            orderBy: { order: 'asc' },
            include: {
              lessons: {
                orderBy: { order: 'asc' },
                select: {
                  ...lessonPreview,
                  progress: { where: { userId }, select: { status: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: id } },
      }),
      this.access.canAccess(userId, id),
    ]);
    return {
      ...course,
      enrolled: !!enrollment,
      canAccess,
      modules: course.modules.map((module) => ({
        ...module,
        lessons: module.lessons.map(({ progress, ...lesson }) => ({
          ...lesson,
          completed: progress.some((p) => p.status === 'COMPLETED'),
        })),
      })),
    };
  }
  @Get('my-courses')
  async myCourses(@Req() req: StudentRequest) {
    const userId = req.user.userId;
    const [enrollments, status] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { userId },
        orderBy: { enrolledAt: 'desc' },
        include: {
          course: {
            include: {
              modules: {
                include: {
                  lessons: {
                    select: {
                      id: true,
                      progress: { where: { userId, status: 'COMPLETED' } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.access.status(userId),
    ]);
    return enrollments.map((enrollment) => {
      const { modules, ...course } = enrollment.course;
      const lessons = modules.flatMap((module) => module.lessons);
      return {
        ...course,
        completedLessons: lessons.filter((lesson) => lesson.progress.length > 0)
          .length,
        lessonCount: lessons.length,
        canAccess: !enrollment.requiresSubscription || status.active,
      };
    });
  }
  @Get('lessons/:id')
  async lesson(
    @Req() req: StudentRequest,
    @Param('id', PositiveIntPipe) id: number,
  ) {
    const lesson = await this.prisma.lesson.findUniqueOrThrow({
      where: { id },
      include: {
        module: true,
        progress: { where: { userId: req.user.userId } },
      },
    });
    await this.access.requireCourse(req.user.userId, lesson.module.courseId);
    const { module, progress, ...content } = lesson;
    return {
      ...content,
      courseId: module.courseId,
      completed: progress.some((p) => p.status === 'COMPLETED'),
    };
  }
  @Get('access')
  status(@Req() req: StudentRequest) {
    return this.access.status(req.user.userId);
  }
  @Post('access/sync')
  sync(@Req() req: StudentRequest) {
    return this.access.sync(req.user.userId);
  }
  @Get('plans')
  plans() {
    return this.access.plans();
  }
  @Post('checkout/simulated')
  simulatedCheckout(
    @Req() req: StudentRequest,
    @Body() dto: SimulatedCheckoutDto,
  ) {
    return this.access.simulatedCheckout(
      req.user.userId,
      dto.planId,
      dto.method,
    );
  }
  @Post('devices')
  device(@Req() req: StudentRequest, @Body() dto: DeviceDto) {
    return this.prisma.pushDevice.upsert({
      where: { token: dto.token },
      create: { token: dto.token, userId: req.user.userId },
      update: { userId: req.user.userId },
    });
  }
  @Delete('devices')
  removeDevice(@Req() req: StudentRequest, @Body() dto: DeviceDto) {
    return this.prisma.pushDevice.deleteMany({
      where: { token: dto.token, userId: req.user.userId },
    });
  }
}
