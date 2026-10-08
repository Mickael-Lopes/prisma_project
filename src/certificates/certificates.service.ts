import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCertificateDto } from './dto/create-certificates.dto';
import { UpdateCertificateDto } from './dto/update-certificates.dto';
import { ListCertificateDto } from './dto/list-certificates.dto';

@Injectable()
export class CertificateService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCertificateDto) {
    return this.prisma.certificate.create({ data: dto });
  }

  findAll(query: ListCertificateDto = new ListCertificateDto()) {
    const { skip, take, ...where } = query;
    return this.prisma.certificate.findMany({
      where,
      skip,
      take,
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.certificate.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdateCertificateDto) {
    return this.prisma.certificate.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.certificate.delete({ where: { id } });
  }
}
