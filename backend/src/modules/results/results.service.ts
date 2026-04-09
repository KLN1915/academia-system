import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService) {}

  // Calificación automática (desde scanner)
  async calculateAndSave(
    studentId: string,
    examId: string,
    detectedAnswers: Record<string, string>,
    scanId?: string,
  ) {
    const answerKey = await this.prisma.answerKey.findMany({
      where: { examId },
      orderBy: { questionNumber: 'asc' },
    });

    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });

    let correctCount = 0;
    let incorrectCount = 0;
    let blankCount = 0;

    for (const key of answerKey) {
      const answer = detectedAnswers[String(key.questionNumber)];
      if (!answer || answer === '') {
        blankCount++;
      } else if (answer.toUpperCase() === key.correctAnswer.toUpperCase()) {
        correctCount++;
      } else {
        incorrectCount++;
      }
    }

    const pointsPerQ = Number(exam!.pointsPerQuestion);
    const negPoints = Number(exam!.negativePoints);
    const score = correctCount * pointsPerQ - incorrectCount * negPoints;
    const maxScore = answerKey.length * pointsPerQ;

    return this.prisma.result.upsert({
      where: { studentId_examId: { studentId, examId } },
      create: {
        studentId,
        examId,
        scanId,
        answers: detectedAnswers,
        correctCount,
        incorrectCount,
        blankCount,
        score: new Decimal(Math.max(0, score)),
        maxScore: new Decimal(maxScore),
      },
      update: {
        scanId,
        answers: detectedAnswers,
        correctCount,
        incorrectCount,
        blankCount,
        score: new Decimal(Math.max(0, score)),
      },
    });
  }

  // Calificación manual: solo ingresa cuántas buenas tuvo
  async manualGrade(data: {
    studentId: string;
    examId: string;
    correctCount: number;
  }) {
    const exam = await this.prisma.exam.findUnique({ where: { id: data.examId } });
    if (!exam) throw new NotFoundException('Examen no encontrado');

    const pointsPerQ = Number(exam.pointsPerQuestion);
    const negPoints = Number(exam.negativePoints);
    const totalQuestions = exam.totalQuestions;

    const incorrectCount = totalQuestions - data.correctCount;
    const score = data.correctCount * pointsPerQ - incorrectCount * negPoints;
    const maxScore = totalQuestions * pointsPerQ;

    return this.prisma.result.upsert({
      where: { studentId_examId: { studentId: data.studentId, examId: data.examId } },
      create: {
        studentId: data.studentId,
        examId: data.examId,
        answers: {},
        correctCount: data.correctCount,
        incorrectCount,
        blankCount: 0,
        score: new Decimal(Math.max(0, score)),
        maxScore: new Decimal(maxScore),
      },
      update: {
        correctCount: data.correctCount,
        incorrectCount,
        blankCount: 0,
        score: new Decimal(Math.max(0, score)),
        maxScore: new Decimal(maxScore),
      },
      include: {
        student: { select: { firstName: true, lastName: true, code: true } },
      },
    });
  }

  // Calificación manual masiva
  async manualGradeBatch(examId: string, grades: { studentId: string; correctCount: number }[]) {
    const results: any[] = [];
    for (const g of grades) {
      const result = await this.manualGrade({
        studentId: g.studentId,
        examId,
        correctCount: g.correctCount,
      });
      results.push(result);
    }
    return results;
  }

  // Ranking general
  async getRanking(examId: string, companyId: string) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });

    const results = await this.prisma.result.findMany({
      where: { examId, student: { companyId } },
      include: {
        student: { select: { firstName: true, lastName: true, grade: true, section: true, code: true } },
      },
      orderBy: { score: 'desc' },
    });

    const passingScore = exam ? Number(exam.passingScore) : 0;

    return results.map((r, i) => ({
      ...r,
      position: i + 1,
      passed: Number(r.score) >= passingScore,
      passingScore,
    }));
  }

  // Ranking por sección
  async getRankingBySection(examId: string, companyId: string, grade: string, section: string) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });

    const results = await this.prisma.result.findMany({
      where: { examId, student: { companyId, grade, section } },
      include: {
        student: { select: { firstName: true, lastName: true, code: true } },
      },
      orderBy: { score: 'desc' },
    });

    const passingScore = exam ? Number(exam.passingScore) : 0;

    return results.map((r, i) => ({
      ...r,
      position: i + 1,
      passed: Number(r.score) >= passingScore,
    }));
  }

  // Historial de un alumno
  async getStudentHistory(studentId: string) {
    return this.prisma.result.findMany({
      where: { studentId },
      include: {
        exam: { select: { name: true, date: true, totalQuestions: true, passingScore: true, maxScore: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Estadísticas completas tipo admisión
  async getExamStats(examId: string, companyId: string) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    const results = await this.prisma.result.findMany({
      where: { examId, student: { companyId } },
      include: { student: { select: { grade: true, section: true } } },
    });

    if (!results.length) {
      return {
        total: 0, average: 0, max: 0, min: 0, median: 0,
        approved: 0, failed: 0, approvalRate: 0,
        passingScore: exam ? Number(exam.passingScore) : 0,
        maxPossible: exam ? Number(exam.maxScore) : 0,
        bySection: [],
        distribution: [],
      };
    }

    const passingScore = exam ? Number(exam.passingScore) : 0;
    const maxPossible = exam ? Number(exam.maxScore || exam.totalQuestions * Number(exam.pointsPerQuestion)) : 0;
    const scores = results.map((r) => Number(r.score)).sort((a, b) => a - b);
    const total = scores.length;
    const average = scores.reduce((a, b) => a + b, 0) / total;
    const max = scores[total - 1];
    const min = scores[0];
    const median = total % 2 === 0
      ? (scores[total / 2 - 1] + scores[total / 2]) / 2
      : scores[Math.floor(total / 2)];

    const approved = scores.filter((s) => s >= passingScore).length;
    const failed = total - approved;
    const approvalRate = Math.round((approved / total) * 100);

    // Distribution by score ranges
    const rangeSize = Math.max(1, Math.ceil(maxPossible / 5));
    const distribution: { range: string; count: number }[] = [];
    for (let i = 0; i < maxPossible; i += rangeSize) {
      const rangeEnd = Math.min(i + rangeSize, maxPossible);
      const count = scores.filter((s) => s >= i && s < rangeEnd).length;
      distribution.push({ range: `${i}-${rangeEnd}`, count });
    }

    // Stats by section
    const sectionMap = new Map<string, number[]>();
    for (const r of results) {
      const key = `${r.student.grade} ${r.student.section}`;
      if (!sectionMap.has(key)) sectionMap.set(key, []);
      sectionMap.get(key)!.push(Number(r.score));
    }

    const bySection = Array.from(sectionMap.entries()).map(([section, scs]) => ({
      section,
      total: scs.length,
      average: Math.round((scs.reduce((a, b) => a + b, 0) / scs.length) * 100) / 100,
      approved: scs.filter((s) => s >= passingScore).length,
      max: Math.max(...scs),
    })).sort((a, b) => b.average - a.average);

    return {
      total,
      average: Math.round(average * 100) / 100,
      max,
      min,
      median,
      approved,
      failed,
      approvalRate,
      passingScore,
      maxPossible,
      bySection,
      distribution,
    };
  }
}
