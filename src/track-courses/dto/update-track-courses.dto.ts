import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateTrackCourseDto } from './create-track-courses.dto';

export class UpdateTrackCourseDto extends PartialType(
  OmitType(CreateTrackCourseDto, ['trackId', 'courseId'] as const),
  { skipNullProperties: false },
) {}
