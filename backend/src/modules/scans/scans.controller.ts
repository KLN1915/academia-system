import {
  Controller, Post, Get, Param, Query, UseGuards, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags, ApiConsumes } from '@nestjs/swagger';
import { ScansService } from './scans.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Scans')
@Controller('scans')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class ScansController {
  constructor(private scansService: ScansService) {}

  @Post(':examId/:studentId')
  @Roles('ADMIN', 'TEACHER')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  processScan(
    @CurrentUser('companyId') companyId: string,
    @Param('examId') examId: string,
    @Param('studentId') studentId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.scansService.processScan(companyId, examId, studentId, file);
  }

  @Get('exam/:examId')
  @Roles('ADMIN', 'TEACHER')
  findByExam(
    @Param('examId') examId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.scansService.findByExam(examId, companyId);
  }

  @Post(':scanId/retry')
  @Roles('ADMIN', 'TEACHER')
  retryScan(
    @Param('scanId') scanId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.scansService.retryScan(scanId, companyId);
  }
}
