import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { Profile } from '../../generated/prisma/enums';

export class CreateUserDto {
  @ApiPropertyOptional({
    enum: Profile,
    default: Profile.USER,
    example: Profile.USER,
    description: 'Função: ADMIN gerencia a plataforma; USER acessa os cursos.',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(Profile)
  profile?: Profile;

  @ApiProperty({ example: 'joao@email.com', description: 'O email do usuário' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'João Silva', description: 'Nome completo' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    example: 'senha123',
    description: 'Senha com no mínimo 6 caracteres',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password!: string;
}
