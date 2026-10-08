import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLearningTrackDto } from './dto/create-tracks.dto';
import { UpdateLearningTrackDto } from './dto/update-tracks.dto';
import { ListLearningTrackDto } from './dto/list-tracks.dto';

@Injectable()
export class LearningTrackService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateLearningTrackDto) {
    return this.prisma.learningTrack.create({ data: dto });
  }

  findAll(query: ListLearningTrackDto = new ListLearningTrackDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.learningTrack.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.learningTrack.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateLearningTrackDto) {
    return this.prisma.learningTrack.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.learningTrack.delete({ where: { id } });
  }
}
