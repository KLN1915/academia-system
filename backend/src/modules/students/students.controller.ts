import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags, ApiConsumes } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { CreateStudentDto, UpdateStudentDto } from './dto/create-student.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Students')
@Controller('students')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class StudentsController {
  constructor(private studentsService: StudentsService) {}

  @Post()
  @Roles('ADMIN', 'TEACHER')
  create(@CurrentUser('companyId') companyId: string, @Body() dto: CreateStudentDto) {
    return this.studentsService.create(companyId, dto);
  }

  @Get()
  @Roles('ADMIN', 'TEACHER')
  findAll(
    @CurrentUser('companyId') companyId: string,
    @Query('grade') grade?: string,
    @Query('section') section?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.studentsService.findAll(companyId, {
      grade,
      section,
      search,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get('grades')
  @Roles('ADMIN', 'TEACHER')
  getGrades(@CurrentUser('companyId') companyId: string) {
    return this.studentsService.getGradesAndSections(companyId);
  }

  @Get('dni/:dni')
  @Roles('ADMIN', 'TEACHER')
  async lookupDni(@Param('dni') dni: string) {
    return this.studentsService.lookupDni(dni);
  }

  @Get(':id')
  @Roles('ADMIN', 'TEACHER')
  findOne(@Param('id') id: string, @CurrentUser('companyId') companyId: string) {
    return this.studentsService.findOne(id, companyId);
  }

  @Patch(':id')
  @Roles('ADMIN', 'TEACHER')
  update(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, companyId, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser('companyId') companyId: string) {
    return this.studentsService.remove(id, companyId);
  }

  @Post('import')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  importExcel(
    @CurrentUser('companyId') companyId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.studentsService.importFromExcel(companyId, file.buffer);
  }
}
