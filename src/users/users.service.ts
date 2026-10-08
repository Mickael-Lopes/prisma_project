import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';
import { PaginationDto } from '../common/pagination.dto';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  profile: true,
  createdAt: true,
  updateAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const salt = await bcrypt.genSalt();
    const hash = await bcrypt.hash(createUserDto.password, salt);

    return this.prisma.user.create({
      data: { ...createUserDto, password: hash },
      select: publicUserSelect,
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findAll(query: PaginationDto = new PaginationDto()) {
    return this.prisma.user.findMany({
      skip: query.skip,
      take: query.take,
      orderBy: { id: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        profile: true,
        createdAt: true,
        updateAt: true,
      },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        profile: true,
        createdAt: true,
        updateAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    }

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id); // Valida se o usuário existe antes de atualizar

    const data = { ...updateUserDto };
    if (data.password) {
      const salt = await bcrypt.genSalt();
      data.password = await bcrypt.hash(data.password, salt);
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: publicUserSelect,
    });
  }

  async remove(id: number) {
    await this.findOne(id); // Valida se o usuário existe antes de remover

    return this.prisma.user.delete({
      where: { id },
      select: publicUserSelect,
    });
  }
}
