import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDate,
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

export class CreatePaymentDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  subscriptionId!: number;

  @ApiProperty({})
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  amount!: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  paidAt?: Date;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  method!: string;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  gatewayTransactionId!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-09-26T12:00:00.000Z',
  })
  @Transform(({ value }: { value: unknown }) => toIsoDate(value))
  @IsDate()
  endsAt!: Date;
}
