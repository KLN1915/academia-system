import { Injectable, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(companyId: string, dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email ya registrado');

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const { password, ...user } = await this.prisma.user.create({
      data: {
        ...dto,
        password: hashedPassword,
        companyId,
      },
    });
    return user;
  }

  async findAll(companyId: string) {
    return this.prisma.user.findMany({
      where: { companyId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true, createdAt: true,
      },
    });
  }

  async update(id: string, companyId: string, dto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id, companyId },
      data: dto,
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true,
      },
    });
  }

  async remove(id: string, companyId: string) {
    return this.prisma.user.update({
      where: { id, companyId },
      data: { isActive: false },
    });
  }
}
