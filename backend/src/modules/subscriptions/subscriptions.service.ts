import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';

type LimitType = 'students' | 'exams' | 'scans';

@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService) {}

  async getSubscription(companyId: string) {
    const sub = await this.prisma.subscription.findUnique({
      where: { companyId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException('Suscripción no encontrada');
    return sub;
  }

  async checkLimit(companyId: string, type: LimitType) {
    const sub = await this.getSubscription(companyId);

    // Check if subscription is active and not expired
    if (!sub.isActive) {
      throw new ForbiddenException('Suscripción inactiva');
    }
    if (sub.endDate && sub.endDate < new Date()) {
      throw new ForbiddenException('Suscripción expirada');
    }

    const plan = sub.plan;

    switch (type) {
      case 'students': {
        if (plan.maxStudents === -1) return; // unlimited
        const count = await this.prisma.student.count({
          where: { companyId, isActive: true },
        });
        if (count >= plan.maxStudents) {
          throw new ForbiddenException(
            `Límite de alumnos alcanzado (${plan.maxStudents}). Actualice su plan.`,
          );
        }
        break;
      }
      case 'exams': {
        if (plan.maxExams === -1) return;
        const count = await this.prisma.exam.count({ where: { companyId } });
        if (count >= plan.maxExams) {
          throw new ForbiddenException(
            `Límite de exámenes alcanzado (${plan.maxExams}). Actualice su plan.`,
          );
        }
        break;
      }
      case 'scans': {
        if (plan.maxScans === -1) return;
        // Reset monthly counter if needed
        await this.resetMonthlyScansIfNeeded(sub);
        const freshSub = await this.prisma.subscription.findUnique({
          where: { companyId },
          include: { plan: true },
        });
        if (freshSub && freshSub.scansUsed >= freshSub.plan.maxScans) {
          throw new ForbiddenException(
            `Límite de escaneos mensual alcanzado (${freshSub.plan.maxScans}). Actualice su plan.`,
          );
        }
        break;
      }
    }
  }

  async incrementScans(companyId: string) {
    await this.prisma.subscription.update({
      where: { companyId },
      data: { scansUsed: { increment: 1 } },
    });
  }

  async getUsage(companyId: string) {
    const sub = await this.getSubscription(companyId);
    const [students, exams] = await Promise.all([
      this.prisma.student.count({ where: { companyId, isActive: true } }),
      this.prisma.exam.count({ where: { companyId } }),
    ]);

    return {
      plan: sub.plan,
      usage: {
        students: { used: students, max: sub.plan.maxStudents },
        exams: { used: exams, max: sub.plan.maxExams },
        scans: { used: sub.scansUsed, max: sub.plan.maxScans },
      },
      subscription: {
        startDate: sub.startDate,
        endDate: sub.endDate,
        isActive: sub.isActive,
      },
    };
  }

  private async resetMonthlyScansIfNeeded(sub: any) {
    const now = new Date();
    const resetAt = new Date(sub.scansResetAt);
    const diffDays = (now.getTime() - resetAt.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays >= 30) {
      await this.prisma.subscription.update({
        where: { id: sub.id },
        data: { scansUsed: 0, scansResetAt: now },
      });
    }
  }
}
