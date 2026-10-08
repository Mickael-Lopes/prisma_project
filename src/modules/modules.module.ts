import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CourseModuleController } from './modules.controller';
import { CourseModuleService } from './modules.service';

@Module({
  imports: [PrismaModule],
  controllers: [CourseModuleController],
  providers: [CourseModuleService],
})
export class ModulesModule {}
