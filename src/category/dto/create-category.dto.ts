import { ApiProperty } from '@nestjs/swagger';
import {IsNotEmpty, IsString} from 'class-validator';

export class CreateCategoryDto {
@ApiProperty({example: 'tecnologia de informação'})
@IsString()
@IsNotEmpty()
name!: String

@ApiProperty({example: 'cursos relacionados a área de desenvolvimento web e IA'})
@IsString()
descripion!: String
}
