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
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ListCategoryDto } from './dto/list-category.dto';

@ApiTags('category')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('category')
export class CategoryController {
  constructor(private readonly service: CategoryService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateCategoryDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListCategoryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar registro pela chave' })
  findOne(@Param('id', PositiveIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @AdminOnly()
  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar registro' })
  update(
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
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

