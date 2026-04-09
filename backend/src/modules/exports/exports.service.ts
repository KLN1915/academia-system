import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import * as XLSX from 'xlsx';
import * as PDFDocument from 'pdfkit';

@Injectable()
export class ExportsService {
  constructor(private prisma: PrismaService) {}

  private async getExamData(examId: string, companyId: string) {
    const exam = await this.prisma.exam.findFirst({
      where: { id: examId, companyId },
    });
    if (!exam) throw new NotFoundException('Examen no encontrado');

    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    const results = await this.prisma.result.findMany({
      where: { examId, student: { companyId } },
      include: {
        student: { select: { firstName: true, lastName: true, grade: true, section: true, code: true, dni: true } },
      },
      orderBy: { score: 'desc' },
    });

    const scores = results.map((r) => Number(r.score));
    const total = scores.length;
    const average = total ? scores.reduce((a, b) => a + b, 0) / total : 0;
    const passingScore = Number(exam.passingScore);
    const approved = scores.filter((s) => s >= passingScore).length;

    return { exam, company, results, stats: { total, average, approved, failed: total - approved, passingScore } };
  }

  async exportExcel(examId: string, companyId: string): Promise<Buffer> {
    const { exam, company, results, stats } = await this.getExamData(examId, companyId);

    const wb = XLSX.utils.book_new();

    // Sheet 1: Ranking
    const rankingData = results.map((r, i) => ({
      'Posición': i + 1,
      'Código': r.student.code,
      'DNI': r.student.dni || '',
      'Apellidos y Nombres': `${r.student.lastName}, ${r.student.firstName}`,
      'Grado': r.student.grade,
      'Sección': r.student.section,
      'Buenas': r.correctCount,
      'Malas': r.incorrectCount,
      'En Blanco': r.blankCount,
      'Nota': Number(r.score),
      'Nota Máxima': Number(r.maxScore),
      'Estado': Number(r.score) >= Number(exam.passingScore) ? 'APROBADO' : 'DESAPROBADO',
    }));

    const ws1 = XLSX.utils.json_to_sheet(rankingData);

    // Set column widths
    ws1['!cols'] = [
      { wch: 8 }, { wch: 12 }, { wch: 10 }, { wch: 35 },
      { wch: 18 }, { wch: 8 }, { wch: 8 }, { wch: 8 },
      { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 14 },
    ];

    XLSX.utils.book_append_sheet(wb, ws1, 'Ranking');

    // Sheet 2: Estadísticas
    const statsData = [
      { 'Métrica': 'Examen', 'Valor': exam.name },
      { 'Métrica': 'Fecha', 'Valor': exam.date.toLocaleDateString('es-PE') },
      { 'Métrica': 'Academia', 'Valor': company?.name || '' },
      { 'Métrica': 'Total Preguntas', 'Valor': exam.totalQuestions },
      { 'Métrica': 'Pts por Pregunta', 'Valor': Number(exam.pointsPerQuestion) },
      { 'Métrica': 'Nota Aprobatoria', 'Valor': stats.passingScore },
      { 'Métrica': '', 'Valor': '' },
      { 'Métrica': 'Total Evaluados', 'Valor': stats.total },
      { 'Métrica': 'Promedio', 'Valor': Math.round(stats.average * 100) / 100 },
      { 'Métrica': 'Aprobados', 'Valor': stats.approved },
      { 'Métrica': 'Desaprobados', 'Valor': stats.failed },
      { 'Métrica': '% Aprobación', 'Valor': stats.total ? `${Math.round((stats.approved / stats.total) * 100)}%` : '0%' },
    ];

    const ws2 = XLSX.utils.json_to_sheet(statsData);
    ws2['!cols'] = [{ wch: 20 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Estadísticas');

    // Sheet 3: Por Sección
    const sectionMap = new Map<string, { scores: number[]; count: number }>();
    for (const r of results) {
      const key = `${r.student.grade} ${r.student.section}`;
      if (!sectionMap.has(key)) sectionMap.set(key, { scores: [], count: 0 });
      const s = sectionMap.get(key)!;
      s.scores.push(Number(r.score));
      s.count++;
    }

    const sectionData = Array.from(sectionMap.entries())
      .map(([section, data]) => ({
        'Sección': section,
        'Evaluados': data.count,
        'Promedio': Math.round((data.scores.reduce((a, b) => a + b, 0) / data.count) * 100) / 100,
        'Máxima': Math.max(...data.scores),
        'Mínima': Math.min(...data.scores),
        'Aprobados': data.scores.filter((s) => s >= stats.passingScore).length,
        '% Aprobación': `${Math.round((data.scores.filter((s) => s >= stats.passingScore).length / data.count) * 100)}%`,
      }))
      .sort((a, b) => b.Promedio - a.Promedio);

    const ws3 = XLSX.utils.json_to_sheet(sectionData);
    ws3['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 8 }, { wch: 8 }, { wch: 10 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Por Sección');

    return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  }

  async exportPdf(examId: string, companyId: string): Promise<Buffer> {
    const { exam, company, results, stats } = await this.getExamData(examId, companyId);
    const passingScore = Number(exam.passingScore);

    return new Promise((resolve) => {
      const doc = new PDFDocument({ size: 'A4', margins: { top: 40, bottom: 40, left: 40, right: 40 } });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      const pageWidth = doc.page.width - 80;

      // ─── HEADER ───
      // Blue header bar
      doc.rect(0, 0, doc.page.width, 100).fill('#2563eb');

      doc.fontSize(22).fillColor('#ffffff').font('Helvetica-Bold')
        .text(company?.name?.toUpperCase() || 'ACADEMIA', 40, 25, { width: pageWidth });

      doc.fontSize(10).fillColor('#bfdbfe').font('Helvetica')
        .text('REPORTE DE RESULTADOS', 40, 55);

      doc.fontSize(10).fillColor('#bfdbfe')
        .text(new Date().toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' }), 40, 70);

      // ─── EXAM INFO ───
      doc.fillColor('#1e3a8a').font('Helvetica-Bold').fontSize(16)
        .text(exam.name, 40, 120);

      doc.fillColor('#64748b').font('Helvetica').fontSize(9)
        .text(`Fecha: ${exam.date.toLocaleDateString('es-PE')}  |  ${exam.totalQuestions} preguntas  |  ${Number(exam.pointsPerQuestion)} pts c/u  |  Aprobatorio: ${passingScore}`, 40, 142);

      // ─── STATS BOXES ───
      const boxY = 170;
      const boxW = (pageWidth - 30) / 4;
      const boxes = [
        { label: 'EVALUADOS', value: String(stats.total), color: '#3b82f6' },
        { label: 'PROMEDIO', value: String(Math.round(stats.average * 100) / 100), color: '#8b5cf6' },
        { label: 'APROBADOS', value: `${stats.approved} (${stats.total ? Math.round((stats.approved / stats.total) * 100) : 0}%)`, color: '#22c55e' },
        { label: 'DESAPROBADOS', value: String(stats.failed), color: '#ef4444' },
      ];

      boxes.forEach((box, i) => {
        const x = 40 + i * (boxW + 10);
        doc.roundedRect(x, boxY, boxW, 55, 6).fill('#f8fafc').stroke('#e2e8f0');
        doc.fillColor(box.color).font('Helvetica-Bold').fontSize(18)
          .text(box.value, x, boxY + 10, { width: boxW, align: 'center' });
        doc.fillColor('#94a3b8').font('Helvetica').fontSize(7)
          .text(box.label, x, boxY + 35, { width: boxW, align: 'center' });
      });

      // ─── RANKING TABLE ───
      doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(12)
        .text('RANKING GENERAL', 40, 245);

      // Table header
      const tableY = 265;
      const colWidths = [30, 55, 170, 70, 40, 40, 50, 70];
      const headers = ['#', 'Código', 'Alumno', 'Grado', 'B', 'M', 'Nota', 'Estado'];

      doc.rect(40, tableY, pageWidth, 20).fill('#1e3a8a');

      let xPos = 40;
      headers.forEach((h, i) => {
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7)
          .text(h, xPos + 3, tableY + 6, { width: colWidths[i], align: i >= 4 ? 'center' : 'left' });
        xPos += colWidths[i];
      });

      // Table rows
      let rowY = tableY + 20;
      const maxRows = Math.min(results.length, 40); // Limit to prevent overflow

      for (let i = 0; i < maxRows; i++) {
        const r = results[i];
        const passed = Number(r.score) >= passingScore;

        // Check if we need a new page
        if (rowY > doc.page.height - 80) {
          doc.addPage();
          rowY = 40;
        }

        // Alternate row colors
        if (i % 2 === 0) {
          doc.rect(40, rowY, pageWidth, 18).fill('#f8fafc');
        }

        const rowData = [
          String(i + 1),
          r.student.code,
          `${r.student.lastName}, ${r.student.firstName}`,
          `${r.student.grade} ${r.student.section}`,
          String(r.correctCount),
          String(r.incorrectCount),
          `${Number(r.score)}/${Number(r.maxScore)}`,
          passed ? 'APROBADO' : 'DESAPROBADO',
        ];

        xPos = 40;
        rowData.forEach((val, j) => {
          if (j === 7) {
            doc.fillColor(passed ? '#16a34a' : '#dc2626');
          } else if (j === 6) {
            doc.fillColor('#1e293b').font('Helvetica-Bold');
          } else {
            doc.fillColor('#374151').font('Helvetica');
          }
          doc.fontSize(7).text(val, xPos + 3, rowY + 5, { width: colWidths[j], align: j >= 4 ? 'center' : 'left' });
          xPos += colWidths[j];
        });

        rowY += 18;
      }

      if (results.length > maxRows) {
        doc.fillColor('#94a3b8').font('Helvetica').fontSize(8)
          .text(`... y ${results.length - maxRows} alumnos más`, 40, rowY + 5);
        rowY += 20;
      }

      // ─── FOOTER ───
      const footerY = doc.page.height - 40;
      doc.fillColor('#cbd5e1').font('Helvetica').fontSize(7)
        .text(`Generado por Academia SaaS | ${company?.name} | ${new Date().toLocaleString('es-PE')}`, 40, footerY, {
          width: pageWidth,
          align: 'center',
        });

      doc.end();
    });
  }
}
