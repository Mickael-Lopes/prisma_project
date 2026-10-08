import { PartialType } from '@nestjs/swagger';
import { CreateCourseModuleDto } from './create-modules.dto';

export class UpdateCourseModuleDto extends PartialType(CreateCourseModuleDto, {
  skipNullProperties: false,
}) {}
