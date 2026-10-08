import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class CreateTrackCourseDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  trackId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  courseId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  order!: number;
}
