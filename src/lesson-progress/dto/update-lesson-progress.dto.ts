import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateLessonProgressDto } from './create-lesson-progress.dto';

export class UpdateLessonProgressDto extends PartialType(
  OmitType(CreateLessonProgressDto, ['userId', 'lessonId'] as const),
  { skipNullProperties: false },
) {}
