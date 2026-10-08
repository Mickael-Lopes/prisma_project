import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { TrackCourseController } from './track-courses.controller';
import { TrackCourseService } from './track-courses.service';

@Module({
  imports: [PrismaModule],
  controllers: [TrackCourseController],
  providers: [TrackCourseService],
})
export class TrackCourseModule {}
