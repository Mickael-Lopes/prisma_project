import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreatePlanDto {
  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({})
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  price!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  durationMonths!: number;
}
