import { PartialType } from '@nestjs/swagger';
import { CreateLearningTrackDto } from './create-tracks.dto';

export class UpdateLearningTrackDto extends PartialType(
  CreateLearningTrackDto,
  { skipNullProperties: false },
) {}
