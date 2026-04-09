import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma.service';
import { ResultsService } from '../results/results.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ScansService {
  private scannerUrl: string;
  private uploadDir: string;

  constructor(
    private prisma: PrismaService,
    private results: ResultsService,
    private subscriptions: SubscriptionsService,
    private config: ConfigService,
  ) {
    this.scannerUrl = this.config.get('SCANNER_SERVICE_URL', 'http://localhost:8000');
    this.uploadDir = this.config.get('UPLOAD_DIR', './uploads');
  }

  async processScan(
    companyId: string,
    examId: string,
    studentId: string,
    file: Express.Multer.File,
  ) {
    // Check scan limits
    await this.subscriptions.checkLimit(companyId, 'scans');

    // Save file locally
    const uploadPath = path.join(this.uploadDir, companyId, examId);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    const fileName = `${studentId}_${Date.now()}${path.extname(file.originalname)}`;
    const filePath = path.join(uploadPath, fileName);
    fs.writeFileSync(filePath, file.buffer);

    // Create scan record
    const scan = await this.prisma.scan.create({
      data: {
        companyId,
        examId,
        imageUrl: filePath,
        status: 'pending',
      },
    });

    try {
      // Get answer key for context
      const answerKey = await this.prisma.answerKey.findMany({
        where: { examId },
        orderBy: { questionNumber: 'asc' },
      });

      // Send to Python scanner service
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
      formData.append('image', blob, file.originalname);
      formData.append('num_questions', String(answerKey.length));
      formData.append('num_choices', '5'); // A-E

      const response = await fetch(`${this.scannerUrl}/scan`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Scanner service error: ${response.statusText}`);
      }

      const scanResult = await response.json();

      // Update scan with results
      await this.prisma.scan.update({
        where: { id: scan.id },
        data: {
          detectedAnswers: scanResult.answers,
          confidence: scanResult.confidence,
          status: 'processed',
        },
      });

      // Increment scan counter
      await this.subscriptions.incrementScans(companyId);

      // Calculate and save result
      const result = await this.results.calculateAndSave(
        studentId,
        examId,
        scanResult.answers,
        scan.id,
      );

      return {
        scan: { id: scan.id, status: 'processed', confidence: scanResult.confidence },
        detectedAnswers: scanResult.answers,
        result,
      };
    } catch (error) {
      await this.prisma.scan.update({
        where: { id: scan.id },
        data: { status: 'failed', errorMessage: error.message },
      });

      throw new BadRequestException(`Error procesando escaneo: ${error.message}`);
    }
  }

  async findByExam(examId: string, companyId: string) {
    return this.prisma.scan.findMany({
      where: { examId, companyId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async retryScan(scanId: string, companyId: string) {
    const scan = await this.prisma.scan.findFirst({
      where: { id: scanId, companyId, status: 'failed' },
    });
    if (!scan) throw new BadRequestException('Escaneo no encontrado o no falló');

    // Re-read file and re-process
    const fileBuffer = fs.readFileSync(scan.imageUrl);
    const file = {
      buffer: fileBuffer,
      originalname: path.basename(scan.imageUrl),
      mimetype: 'image/png',
    } as Express.Multer.File;

    // Similar logic to processScan but reusing existing scan record
    const answerKey = await this.prisma.answerKey.findMany({
      where: { examId: scan.examId },
    });

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'image/png' });
    formData.append('image', blob, 'retry.png');
    formData.append('num_questions', String(answerKey.length));
    formData.append('num_choices', '5');

    const response = await fetch(`${this.scannerUrl}/scan`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) throw new BadRequestException('Error en reintento de escaneo');

    const scanResult = await response.json();

    await this.prisma.scan.update({
      where: { id: scanId },
      data: {
        detectedAnswers: scanResult.answers,
        confidence: scanResult.confidence,
        status: 'processed',
        errorMessage: null,
      },
    });

    return { scan: scanId, status: 'processed', answers: scanResult.answers };
  }
}
