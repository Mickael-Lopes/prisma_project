import { AdminOnly } from '../auth/admin.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PositiveIntPipe } from '../common/positive-int.pipe';
import { LessonProgressService } from './lesson-progress.service';
import { CreateLessonProgressDto } from './dto/create-lesson-progress.dto';
import { UpdateLessonProgressDto } from './dto/update-lesson-progress.dto';
import { ListLessonProgressDto } from './dto/list-lesson-progress.dto';

@ApiTags('lesson-progress')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('lesson-progress')
export class LessonProgressController {
  constructor(private readonly service: LessonProgressService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateLessonProgressDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListLessonProgressDto) {
    return this.service.findAll(query);
  }

  @Get(':userId/:lessonId')
  @ApiOperation({ summary: 'Buscar registro pela chave' })
  findOne(
    @Param('userId', PositiveIntPipe) userId: number,
    @Param('lessonId', PositiveIntPipe) lessonId: number,
  ) {
    return this.service.findOne(userId, lessonId);
  }

  @AdminOnly()
  @Patch(':userId/:lessonId')
  @ApiOperation({ summary: 'Atualizar registro' })
  update(
    @Param('userId', PositiveIntPipe) userId: number,
    @Param('lessonId', PositiveIntPipe) lessonId: number,
    @Body() dto: UpdateLessonProgressDto,
  ) {
    return this.service.update(userId, lessonId, dto);
  }

  @AdminOnly()
  @Delete(':userId/:lessonId')
  @ApiOperation({ summary: 'Excluir registro' })
  remove(
    @Param('userId', PositiveIntPipe) userId: number,
    @Param('lessonId', PositiveIntPipe) lessonId: number,
  ) {
    return this.service.remove(userId, lessonId);
  }
}

