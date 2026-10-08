import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class CreateCourseModuleDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  courseId!: number;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  order!: number;
}
