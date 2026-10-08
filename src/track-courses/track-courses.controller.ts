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
import { TrackCourseService } from './track-courses.service';
import { CreateTrackCourseDto } from './dto/create-track-courses.dto';
import { UpdateTrackCourseDto } from './dto/update-track-courses.dto';
import { ListTrackCourseDto } from './dto/list-track-courses.dto';

@ApiTags('track-courses')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('track-courses')
export class TrackCourseController {
  constructor(private readonly service: TrackCourseService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateTrackCourseDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListTrackCourseDto) {
    return this.service.findAll(query);
  }

  @Get(':trackId/:courseId')
  @ApiOperation({ summary: 'Buscar registro pela chave' })
  findOne(
    @Param('trackId', PositiveIntPipe) trackId: number,
    @Param('courseId', PositiveIntPipe) courseId: number,
  ) {
    return this.service.findOne(trackId, courseId);
  }

  @AdminOnly()
  @Patch(':trackId/:courseId')
  @ApiOperation({ summary: 'Atualizar registro' })
  update(
    @Param('trackId', PositiveIntPipe) trackId: number,
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Body() dto: UpdateTrackCourseDto,
  ) {
    return this.service.update(trackId, courseId, dto);
  }

  @AdminOnly()
  @Delete(':trackId/:courseId')
  @ApiOperation({ summary: 'Excluir registro' })
  remove(
    @Param('trackId', PositiveIntPipe) trackId: number,
    @Param('courseId', PositiveIntPipe) courseId: number,
  ) {
    return this.service.remove(trackId, courseId);
  }
}

