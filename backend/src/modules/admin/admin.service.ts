import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ─── EMPRESAS ───

  async getAllCompanies(search?: string) {
    return this.prisma.company.findMany({
      where: search
        ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] }
        : undefined,
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { users: true, students: true, exams: true, scans: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCompanyDetail(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: {
        subscription: { include: { plan: true } },
        users: { select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true } },
        payments: { include: { plan: true }, orderBy: { createdAt: 'desc' }, take: 20 },
        _count: { select: { students: true, exams: true, scans: true } },
      },
    });
    if (!company) throw new NotFoundException('Empresa no encontrada');
    return company;
  }

  async toggleBlockCompany(companyId: string) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Empresa no encontrada');

    return this.prisma.company.update({
      where: { id: companyId },
      data: { isBlocked: !company.isBlocked },
    });
  }

  async changePlan(companyId: string, planId: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException('Plan no encontrado');

    const endDate = plan.durationDays
      ? new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000)
      : null;

    return this.prisma.subscription.upsert({
      where: { companyId },
      create: { companyId, planId, endDate },
      update: { planId, endDate, scansUsed: 0, scansResetAt: new Date() },
      include: { plan: true },
    });
  }

  // ─── PAGOS ───

  async getAllPayments(status?: string) {
    return this.prisma.payment.findMany({
      where: status ? { status } : undefined,
      include: {
        company: { select: { name: true, email: true } },
        plan: { select: { displayName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getPendingPayments() {
    return this.prisma.payment.findMany({
      where: { status: 'pending' },
      include: {
        company: { select: { name: true, email: true } },
        plan: { select: { displayName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async confirmPayment(paymentId: string, adminId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { plan: true },
    });
    if (!payment) throw new NotFoundException('Pago no encontrado');

    // Confirm payment
    const confirmed = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'confirmed',
        confirmedAt: new Date(),
        confirmedBy: adminId,
      },
    });

    // Activate/update subscription
    await this.prisma.subscription.upsert({
      where: { companyId: payment.companyId },
      create: {
        companyId: payment.companyId,
        planId: payment.planId,
        startDate: payment.periodStart,
        endDate: payment.periodEnd,
        scansUsed: 0,
      },
      update: {
        planId: payment.planId,
        startDate: payment.periodStart,
        endDate: payment.periodEnd,
        isActive: true,
        scansUsed: 0,
        scansResetAt: new Date(),
      },
    });

    return confirmed;
  }

  async rejectPayment(paymentId: string, adminId: string) {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'rejected',
        confirmedAt: new Date(),
        confirmedBy: adminId,
      },
    });
  }

  async createManualPayment(data: {
    companyId: string;
    planId: string;
    amount: number;
    method: string;
    reference?: string;
    notes?: string;
    months: number;
  }) {
    const now = new Date();
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + data.months);

    const payment = await this.prisma.payment.create({
      data: {
        companyId: data.companyId,
        planId: data.planId,
        amount: data.amount,
        method: data.method,
        reference: data.reference,
        notes: data.notes,
        status: 'confirmed',
        periodStart: now,
        periodEnd: endDate,
        confirmedAt: now,
      },
      include: { company: true, plan: true },
    });

    // Activate subscription
    await this.prisma.subscription.upsert({
      where: { companyId: data.companyId },
      create: {
        companyId: data.companyId,
        planId: data.planId,
        startDate: now,
        endDate: endDate,
      },
      update: {
        planId: data.planId,
        startDate: now,
        endDate: endDate,
        isActive: true,
        scansUsed: 0,
        scansResetAt: now,
      },
    });

    return payment;
  }

  // ─── PLANES ───

  async updatePlan(planId: string, data: {
    displayName?: string;
    maxStudents?: number;
    maxExams?: number;
    maxScans?: number;
    price?: number;
  }) {
    return this.prisma.plan.update({
      where: { id: planId },
      data,
    });
  }

  // ─── ESTADÍSTICAS ───

  async getSystemStats() {
    const [companies, users, students, exams, scans, payments] = await Promise.all([
      this.prisma.company.count(),
      this.prisma.user.count(),
      this.prisma.student.count(),
      this.prisma.exam.count(),
      this.prisma.scan.count(),
      this.prisma.payment.aggregate({
        where: { status: 'confirmed' },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    const planDistribution = await this.prisma.subscription.groupBy({
      by: ['planId'],
      _count: true,
    });

    // Revenue last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentPayments = await this.prisma.payment.findMany({
      where: { status: 'confirmed', createdAt: { gte: sixMonthsAgo } },
      select: { amount: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    // New companies last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newCompanies = await this.prisma.company.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    });

    // Active vs blocked
    const blockedCompanies = await this.prisma.company.count({ where: { isBlocked: true } });

    return {
      companies,
      newCompanies,
      blockedCompanies,
      users,
      students,
      exams,
      scans,
      revenue: {
        total: payments._sum.amount || 0,
        count: payments._count,
      },
      planDistribution,
      recentPayments: recentPayments.map((p) => ({
        amount: p.amount,
        date: p.createdAt,
      })),
    };
  }

  // ─── ACTIVIDAD ───

  async getRecentActivity(limit = 50) {
    return this.prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
