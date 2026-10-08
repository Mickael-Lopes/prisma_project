import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-reviews.dto';
import { UpdateReviewDto } from './dto/update-reviews.dto';
import { ListReviewDto } from './dto/list-reviews.dto';

@Injectable()
export class ReviewService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateReviewDto) {
    return this.prisma.review.create({ data: dto });
  }

  findAll(query: ListReviewDto = new ListReviewDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.review.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.review.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateReviewDto) {
    return this.prisma.review.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.review.delete({ where: { id } });
  }
}
