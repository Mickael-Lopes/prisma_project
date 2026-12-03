import { ownUserId, requireOwner } from '../common/student-scope';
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
import { SubscriptionService } from './subscriptions.service';
import { CreateSubscriptionDto } from './dto/create-subscriptions.dto';
import { UpdateSubscriptionDto } from './dto/update-subscriptions.dto';
import { ListSubscriptionDto } from './dto/list-subscriptions.dto';

@ApiTags('subscriptions')
@ApiBearerAuth('token')
@UseGuards(AuthGuard('jwt'))
@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly service: SubscriptionService) {}

  @AdminOnly()
  @Post()
  @ApiOperation({ summary: 'Criar registro' })
  create(@Body() dto: CreateSubscriptionDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros com filtros e paginação' })
  findAll(@Query() query: ListSubscriptionDto, @Req() req: StudentRequest) {
    const userId = ownUserId(req);
    if (userId !== undefined) query.userId = userId;
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar registro pela chave' })
  async findOne(
    @Param('id', PositiveIntPipe) id: number,
    @Req() req: StudentRequest,
  ) {
    const record = await this.service.findOne(id);
    requireOwner(req, record.userId);
    return record;
  }

  @AdminOnly()
  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar registro' })
  update(
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: UpdateSubscriptionDto,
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
