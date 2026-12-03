import { ownUserId } from '../common/student-scope';
import type { StudentRequest } from '../mobile/mobile.dto';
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
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PositiveIntPipe } from '../common/positive-int.pipe';
import { LessonService } from './lessons.service';
import { CreateLessonDto } from './dto/create-lessons.dto';
import { UpdateLessonDto } from './dto/update-lessons.dto';
import { ListLessonDto } from './dto/list-lessons.dto';

@ApiTags('lessons')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('lessons')
export class LessonController {
  constructor(private readonly service: LessonService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateLessonDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListLessonDto, @Req() req: StudentRequest) {
    return this.service.findAll(query, ownUserId(req));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar registro pela chave' })
  findOne(
    @Param('id', PositiveIntPipe) id: number,
    @Req() req: StudentRequest,
  ) {
    return this.service.findOne(id, ownUserId(req));
  }

  @AdminOnly()
  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar registro' })
  update(
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.service.update(id, dto);
  }

  @AdminOnly()
  @Delete(':id')
  @ApiOperation({ summary: 'Excluir registro' })
  remove(@Param('id', PositiveIntPipe) id: number) {
    return this.service.remove(id);
  }
}
