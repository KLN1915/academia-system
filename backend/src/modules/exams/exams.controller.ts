import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ExamsService } from './exams.service';
import { CreateExamDto, UpdateExamDto } from './dto/create-exam.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Exams')
@Controller('exams')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class ExamsController {
  constructor(private examsService: ExamsService) {}

  @Post()
  @Roles('ADMIN', 'TEACHER')
  create(@CurrentUser('companyId') companyId: string, @Body() dto: CreateExamDto) {
    return this.examsService.create(companyId, dto);
  }

  @Get()
  @Roles('ADMIN', 'TEACHER')
  findAll(@CurrentUser('companyId') companyId: string) {
    return this.examsService.findAll(companyId);
  }

  @Get(':id')
  @Roles('ADMIN', 'TEACHER')
  findOne(@Param('id') id: string, @CurrentUser('companyId') companyId: string) {
    return this.examsService.findOne(id, companyId);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: UpdateExamDto,
  ) {
    return this.examsService.update(id, companyId, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser('companyId') companyId: string) {
    return this.examsService.remove(id, companyId);
  }
}
