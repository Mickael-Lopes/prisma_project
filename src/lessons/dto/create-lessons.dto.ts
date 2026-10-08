import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';
import { ContentType } from '../../generated/prisma/enums';

export class CreateLessonDto {
  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  moduleId!: number;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ enum: ContentType })
  @IsEnum(ContentType)
  contentType!: ContentType;

  @ApiProperty({})
  @IsString()
  @IsNotEmpty()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  contentUrl!: string;

  @ApiProperty({})
  @IsInt()
  @Min(0)
  @Max(2147483647)
  durationMinutes!: number;

  @ApiProperty({})
  @IsInt()
  @Min(1)
  @Max(2147483647)
  order!: number;
}
