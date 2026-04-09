import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SubscriptionsService } from './subscriptions.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CompanyInterceptor } from '../../common/interceptors/company.interceptor';

@ApiTags('Subscriptions')
@Controller('subscription')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UseInterceptors(CompanyInterceptor)
@ApiBearerAuth()
export class SubscriptionsController {
  constructor(private subscriptionsService: SubscriptionsService) {}

  @Get()
  @Roles('ADMIN')
  getMySubscription(@CurrentUser('companyId') companyId: string) {
    return this.subscriptionsService.getSubscription(companyId);
  }

  @Get('usage')
  @Roles('ADMIN', 'TEACHER')
  getUsage(@CurrentUser('companyId') companyId: string) {
    return this.subscriptionsService.getUsage(companyId);
  }
}
