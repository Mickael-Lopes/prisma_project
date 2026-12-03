import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { MobileModule } from './mobile/mobile.module';
import { AdminGuard } from './auth/admin.guard';
import { PrismaExceptionFilter } from './common/prisma-exception.filter';
import { PaymentModule } from './payments/payments.module';
import { SubscriptionModule } from './subscriptions/subscriptions.module';
import { PlanModule } from './plans/plans.module';
import { CertificateModule } from './certificates/certificates.module';
import { TrackCourseModule } from './track-courses/track-courses.module';
import { LearningTrackModule } from './tracks/tracks.module';
import { ReviewModule } from './reviews/reviews.module';
import { LessonProgressModule } from './lesson-progress/lesson-progress.module';
import { EnrollmentModule } from './enrollments/enrollments.module';
import { LessonModule } from './lessons/lessons.module';
import { ModulesModule } from './modules/modules.module';
import { CourseModule } from './courses/courses.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CategoryModule } from './category/category.module';

@Module({
  imports: [
    MobileModule,
    PrismaModule,
    UsersModule,
    AuthModule,
    CategoryModule,
    CourseModule,
    ModulesModule,
    LessonModule,
    EnrollmentModule,
    LessonProgressModule,
    ReviewModule,
    LearningTrackModule,
    TrackCourseModule,
    CertificateModule,
    PlanModule,
    SubscriptionModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: AdminGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
