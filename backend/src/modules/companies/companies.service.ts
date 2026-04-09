import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: string) {
    return this.prisma.company.findUnique({
      where: { id },
      include: { subscription: { include: { plan: true } } },
    });
  }

  async findBySlug(slug: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        email: true,
        isBlocked: true,
      },
    });
    if (!company) throw new NotFoundException('Academia no encontrada');
    if (company.isBlocked) throw new NotFoundException('Academia no disponible');
    return company;
  }

  async update(id: string, data: { name?: string; phone?: string; address?: string }) {
    return this.prisma.company.update({ where: { id }, data });
  }

  async getStats(companyId: string) {
    const [students, exams, scans] = await Promise.all([
      this.prisma.student.count({ where: { companyId, isActive: true } }),
      this.prisma.exam.count({ where: { companyId } }),
      this.prisma.scan.count({ where: { companyId } }),
    ]);
    return { students, exams, scans };
  }
}
