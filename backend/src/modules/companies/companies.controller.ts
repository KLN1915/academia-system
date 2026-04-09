import { Controller, Get, Patch, Param, Body, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Company')
@Controller('company')
export class CompaniesController {
  constructor(private companiesService: CompaniesService) {}

  // PUBLIC - Resolver tenant por slug (no requiere auth)
  @Get('resolve/:slug')
  resolveBySlug(@Param('slug') slug: string) {
    return this.companiesService.findBySlug(slug);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @UseInterceptors(CompanyInterceptor)
  @Roles('ADMIN', 'TEACHER')
  @ApiBearerAuth()
  getMyCompany(@CurrentUser('companyId') companyId: string) {
    return this.companiesService.findOne(companyId);
  }

  @Get('stats')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @UseInterceptors(CompanyInterceptor)
  @Roles('ADMIN', 'TEACHER')
  @ApiBearerAuth()
  getStats(@CurrentUser('companyId') companyId: string) {
    return this.companiesService.getStats(companyId);
  }

  @Patch()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @UseInterceptors(CompanyInterceptor)
  @Roles('ADMIN')
  @ApiBearerAuth()
  update(
    @CurrentUser('companyId') companyId: string,
    @Body() data: { name?: string; phone?: string; address?: string },
  ) {
    return this.companiesService.update(companyId, data);
  }
}
