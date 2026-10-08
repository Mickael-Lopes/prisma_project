import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LearningTrackController } from './tracks.controller';
import { LearningTrackService } from './tracks.service';

@Module({
  imports: [PrismaModule],
  controllers: [LearningTrackController],
  providers: [LearningTrackService],
})
export class LearningTrackModule {}
