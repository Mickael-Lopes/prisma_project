import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDate,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { toIsoDate } from '../../common/iso-date';

export class CreateReviewDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  userId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  courseId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  comment?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  reviewedAt?: Date;
}
