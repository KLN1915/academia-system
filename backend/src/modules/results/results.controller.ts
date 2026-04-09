import { Controller, Get, Post, Param, Query, Body, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResultsService } from './results.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Results')
@Controller('results')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class ResultsController {
  constructor(private resultsService: ResultsService) {}

  // Calificación manual masiva (DEBE ir antes de 'manual' individual)
  @Post('manual-batch')
  @Roles('ADMIN', 'TEACHER')
  manualGradeBatch(@Body() data: { examId: string; grades: { studentId: string; correctCount: number }[] }) {
    return this.resultsService.manualGradeBatch(data.examId, data.grades);
  }

  // Calificación manual individual
  @Post('manual')
  @Roles('ADMIN', 'TEACHER')
  manualGrade(@Body() data: { studentId: string; examId: string; correctCount: number }) {
    return this.resultsService.manualGrade(data);
  }

  @Get('exam/:examId/ranking')
  @Roles('ADMIN', 'TEACHER')
  getRanking(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.resultsService.getRanking(examId, companyId);
  }

  @Get('exam/:examId/ranking/section')
  @Roles('ADMIN', 'TEACHER')
  getRankingBySection(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
    @Query('grade') grade: string,
    @Query('section') section: string,
  ) {
    return this.resultsService.getRankingBySection(examId, companyId, grade, section);
  }

  @Get('exam/:examId/stats')
  @Roles('ADMIN', 'TEACHER')
  getExamStats(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.resultsService.getExamStats(examId, companyId);
  }

  @Get('student/:studentId/history')
  @Roles('ADMIN', 'TEACHER')
  getStudentHistory(@Param('studentId') studentId: string) {
    return this.resultsService.getStudentHistory(studentId);
  }
}
