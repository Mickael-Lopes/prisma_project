import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsInt, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { toIsoDate } from '../../common/iso-date';

export class CreateSubscriptionDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  userId!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  planId!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  startsAt!: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  endsAt!: Date;
}
