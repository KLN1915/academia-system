import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { CreateExamDto, UpdateExamDto } from './dto/create-exam.dto';

@Injectable()
export class ExamsService {
  constructor(
    private prisma: PrismaService,
    private subscriptions: SubscriptionsService,
  ) {}

  async create(companyId: string, dto: CreateExamDto) {
    await this.subscriptions.checkLimit(companyId, 'exams');

    const { answerKey, ...examData } = dto;
    const maxScore = dto.totalQuestions * (dto.pointsPerQuestion || 1);

    return this.prisma.exam.create({
      data: {
        ...examData,
        date: new Date(dto.date),
        maxScore,
        passingScore: dto.passingScore || 0,
        companyId,
        ...(answerKey?.length && {
          answerKey: {
            create: answerKey.map((ak) => ({
              questionNumber: ak.questionNumber,
              correctAnswer: ak.correctAnswer.toUpperCase(),
            })),
          },
        }),
      },
      include: { answerKey: { orderBy: { questionNumber: 'asc' } } },
    });
  }

  async findAll(companyId: string) {
    return this.prisma.exam.findMany({
      where: { companyId, isActive: true },
      include: { _count: { select: { results: true, scans: true } } },
      orderBy: { date: 'desc' },
    });
  }

  async findOne(id: string, companyId: string) {
    const exam = await this.prisma.exam.findFirst({
      where: { id, companyId },
      include: {
        answerKey: { orderBy: { questionNumber: 'asc' } },
        _count: { select: { results: true, scans: true } },
      },
    });
    if (!exam) throw new NotFoundException('Examen no encontrado');
    return exam;
  }

  async update(id: string, companyId: string, dto: UpdateExamDto) {
    return this.prisma.exam.update({
      where: { id, companyId },
      data: dto,
    });
  }

  async remove(id: string, companyId: string) {
    return this.prisma.exam.update({
      where: { id, companyId },
      data: { isActive: false },
    });
  }
}
