import { Controller, Get, Param, Res, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ExportsService } from './exports.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Exports')
@Controller('exports')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class ExportsController {
  constructor(private exportsService: ExportsService) {}

  @Get('exam/:examId/excel')
  @Roles('ADMIN', 'TEACHER')
  async exportExcel(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportsService.exportExcel(examId, companyId);

    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename=resultados-${examId}.xlsx`,
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }

  @Get('exam/:examId/pdf')
  @Roles('ADMIN', 'TEACHER')
  async exportPdf(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportsService.exportPdf(examId, companyId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=resultados-${examId}.pdf`,
      'Content-Length': buffer.length,
    });

    res.send(buffer);
  }
}
