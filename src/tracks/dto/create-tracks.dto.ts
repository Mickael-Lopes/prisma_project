import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class CreateLearningTrackDto {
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
  categoryId!: number;
}
