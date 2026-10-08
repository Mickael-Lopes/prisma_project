import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { toIsoDate } from '../../common/iso-date';
import { CourseLevel } from '../../generated/prisma/enums';

export class CreateCourseDto {
  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  instructorId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  categoryId!: number;

  @ApiProperty({ enum: CourseLevel })
  @IsEnum(CourseLevel)
  level!: CourseLevel;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  publishedAt?: Date;

  @ApiPropertyOptional({})
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  totalLessons?: number;

  @ApiPropertyOptional({})
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  totalHours?: number;
}
