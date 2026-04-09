import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { CreateStudentDto, UpdateStudentDto } from './dto/create-student.dto';
import * as XLSX from 'xlsx';

@Injectable()
export class StudentsService {
  private dniApiKey: string;

  constructor(
    private prisma: PrismaService,
    private subscriptions: SubscriptionsService,
    private config: ConfigService,
  ) {
    this.dniApiKey = this.config.get('DNI_API_KEY', '');
  }

  async create(companyId: string, dto: CreateStudentDto) {
    await this.subscriptions.checkLimit(companyId, 'students');
    return this.prisma.student.create({
      data: { ...dto, companyId },
    });
  }

  async findAll(
    companyId: string,
    options?: { grade?: string; section?: string; search?: string; page?: number; limit?: number },
  ) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = { companyId, isActive: true };
    if (options?.grade) where.grade = options.grade;
    if (options?.section) where.section = options.section;
    if (options?.search) {
      where.OR = [
        { firstName: { contains: options.search, mode: 'insensitive' } },
        { lastName: { contains: options.search, mode: 'insensitive' } },
        { code: { contains: options.search, mode: 'insensitive' } },
        { dni: { contains: options.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.student.findMany({
        where,
        orderBy: [{ grade: 'asc' }, { section: 'asc' }, { lastName: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.student.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, companyId: string) {
    return this.prisma.student.findFirst({
      where: { id, companyId },
      include: { results: { include: { exam: true }, orderBy: { createdAt: 'desc' } } },
    });
  }

  async update(id: string, companyId: string, dto: UpdateStudentDto) {
    return this.prisma.student.update({
      where: { id, companyId },
      data: dto,
    });
  }

  async remove(id: string, companyId: string) {
    return this.prisma.student.update({
      where: { id, companyId },
      data: { isActive: false },
    });
  }

  async importFromExcel(companyId: string, buffer: Buffer) {
    await this.subscriptions.checkLimit(companyId, 'students');

    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<any>(sheet);

    if (!rows.length) throw new BadRequestException('El archivo está vacío');

    const students = rows.map((row: any) => ({
      companyId,
      code: String(row.codigo || row.code || ''),
      firstName: String(row.nombres || row.firstName || ''),
      lastName: String(row.apellidos || row.lastName || ''),
      grade: String(row.grado || row.grade || ''),
      section: String(row.seccion || row.section || ''),
      dni: row.dni ? String(row.dni) : null,
    }));

    const invalid = students.filter((s) => !s.code || !s.firstName || !s.lastName);
    if (invalid.length) {
      throw new BadRequestException(
        `${invalid.length} filas con datos incompletos (requiere: codigo, nombres, apellidos)`,
      );
    }

    const result = await this.prisma.student.createMany({
      data: students,
      skipDuplicates: true,
    });

    return { imported: result.count, total: students.length };
  }

  async lookupDni(dni: string) {
    if (!dni || dni.length !== 8) {
      throw new BadRequestException('DNI debe tener 8 dígitos');
    }

    if (!this.dniApiKey) {
      throw new NotFoundException('API de consulta DNI no configurada');
    }

    const response = await fetch(
      `https://api.perudevs.com/api/v1/dni/simple?document=${dni}&key=${this.dniApiKey}`,
    );

    const data = await response.json();

    if (!data.estado) {
      throw new NotFoundException('DNI no encontrado');
    }

    return {
      dni: data.resultado.id,
      firstName: data.resultado.nombres,
      lastName: `${data.resultado.apellido_paterno} ${data.resultado.apellido_materno}`,
      fullName: data.resultado.nombre_completo,
      paternalSurname: data.resultado.apellido_paterno,
      maternalSurname: data.resultado.apellido_materno,
    };
  }

  async getGradesAndSections(companyId: string) {
    const students = await this.prisma.student.findMany({
      where: { companyId, isActive: true },
      select: { grade: true, section: true },
      distinct: ['grade', 'section'],
      orderBy: [{ grade: 'asc' }, { section: 'asc' }],
    });
    return students;
  }
}
