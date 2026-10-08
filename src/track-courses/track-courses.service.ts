import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTrackCourseDto } from './dto/create-track-courses.dto';
import { UpdateTrackCourseDto } from './dto/update-track-courses.dto';
import { ListTrackCourseDto } from './dto/list-track-courses.dto';

@Injectable()
export class TrackCourseService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTrackCourseDto) {
    return this.prisma.trackCourse.create({ data: dto });
  }

  findAll(query: ListTrackCourseDto = new ListTrackCourseDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.trackCourse.findMany({
      where,
      skip,
      take,
      orderBy: [{ trackId: 'asc' }, { order: 'asc' }],
    });
  }

  findOne(trackId: number, courseId: number) {
    return this.prisma.trackCourse.findUniqueOrThrow({
      where: { trackId_courseId: { trackId, courseId } },
    });
  }

  update(trackId: number, courseId: number, dto: UpdateTrackCourseDto) {
    return this.prisma.trackCourse.update({
      where: { trackId_courseId: { trackId, courseId } },
      data: dto,
    });
  }

  remove(trackId: number, courseId: number) {
    return this.prisma.trackCourse.delete({
      where: { trackId_courseId: { trackId, courseId } },
    });
  }
}
