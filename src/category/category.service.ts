import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ListCategoryDto } from './dto/list-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: dto });
  }

  findAll(query: ListCategoryDto = new ListCategoryDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.category.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.category.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateCategoryDto) {
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.category.delete({ where: { id } });
  }
}
