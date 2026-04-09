import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma.service';
import { LoginDto, RegisterCompanyDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { company: true },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Cuenta desactivada');
    }

    if (user.company?.isBlocked) {
      throw new UnauthorizedException('Empresa bloqueada');
    }

    return this.generateToken(user);
  }

  async registerCompany(dto: RegisterCompanyDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email ya registrado');

    const slug = dto.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const demoPlan = await this.prisma.plan.findUnique({
      where: { name: 'demo' },
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: dto.companyName,
          slug,
          email: dto.email,
        },
      });

      if (demoPlan) {
        const endDate = demoPlan.durationDays
          ? new Date(Date.now() + demoPlan.durationDays * 24 * 60 * 60 * 1000)
          : null;

        await tx.subscription.create({
          data: {
            companyId: company.id,
            planId: demoPlan.id,
            endDate,
          },
        });
      }

      const hashedPassword = await bcrypt.hash(dto.password, 10);

      const user = await tx.user.create({
        data: {
          email: dto.email,
          password: hashedPassword,
          firstName: dto.firstName,
          lastName: dto.lastName,
          role: 'ADMIN',
          companyId: company.id,
        },
      });

      return user;
    });

    return this.generateToken(result);
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        company: {
          include: {
            subscription: { include: { plan: true } },
          },
        },
      },
    });

    const { password, ...profile } = user!;
    return profile;
  }

  private generateToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    };

    return {
      accessToken: this.jwt.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
      },
    };
  }
}
