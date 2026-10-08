import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { toIsoDate } from '../../common/iso-date';
import { ProgressStatus } from '../../generated/prisma/enums';

export class CreateLessonProgressDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  userId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  lessonId!: number;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  completedAt?: Date | null;

  @ApiPropertyOptional({ enum: ProgressStatus })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(ProgressStatus)
  status?: ProgressStatus;
}
