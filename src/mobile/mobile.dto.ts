import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  Min,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../common/pagination.dto';

export class RegisterDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
export class CatalogDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
export class DeviceDto {
  @ApiProperty()
  @IsString()
  @Matches(/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/)
  @MaxLength(255)
  token!: string;
}
export const paymentMethods = ['PIX', 'Cartão de crédito', 'Boleto'] as const;
export class SimulatedCheckoutDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  planId!: number;

  @ApiProperty({ enum: paymentMethods })
  @IsIn(paymentMethods)
  method!: (typeof paymentMethods)[number];
}
export type StudentRequest = { user: { userId: number; profile: string } };
