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
import { CertificateService } from './certificates.service';
import { CreateCertificateDto } from './dto/create-certificates.dto';
import { UpdateCertificateDto } from './dto/update-certificates.dto';
import { ListCertificateDto } from './dto/list-certificates.dto';

@ApiTags('certificates')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('certificates')
export class CertificateController {
  constructor(private readonly service: CertificateService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateCertificateDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListCertificateDto) {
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
    @Body() dto: UpdateCertificateDto,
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

