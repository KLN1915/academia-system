import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('SUPERADMIN')
@ApiBearerAuth()
export class AdminController {
  constructor(private adminService: AdminService) {}

  // ─── EMPRESAS ───

  @Get('companies')
  getAllCompanies(@Query('search') search?: string) {
    return this.adminService.getAllCompanies(search);
  }

  @Get('companies/:id')
  getCompanyDetail(@Param('id') id: string) {
    return this.adminService.getCompanyDetail(id);
  }

  @Patch('companies/:id/toggle-block')
  toggleBlock(@Param('id') id: string) {
    return this.adminService.toggleBlockCompany(id);
  }

  @Patch('companies/:id/change-plan')
  changePlan(@Param('id') id: string, @Body('planId') planId: string) {
    return this.adminService.changePlan(id, planId);
  }

  // ─── PAGOS ───

  @Get('payments')
  getAllPayments(@Query('status') status?: string) {
    return this.adminService.getAllPayments(status);
  }

  @Get('payments/pending')
  getPendingPayments() {
    return this.adminService.getPendingPayments();
  }

  @Patch('payments/:id/confirm')
  confirmPayment(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.confirmPayment(id, adminId);
  }

  @Patch('payments/:id/reject')
  rejectPayment(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.rejectPayment(id, adminId);
  }

  @Post('payments/manual')
  createManualPayment(@Body() data: {
    companyId: string;
    planId: string;
    amount: number;
    method: string;
    reference?: string;
    notes?: string;
    months: number;
  }) {
    return this.adminService.createManualPayment(data);
  }

  // ─── PLANES ───

  @Patch('plans/:id')
  updatePlan(@Param('id') id: string, @Body() data: {
    displayName?: string;
    maxStudents?: number;
    maxExams?: number;
    maxScans?: number;
    price?: number;
  }) {
    return this.adminService.updatePlan(id, data);
  }

  // ─── ESTADÍSTICAS ───

  @Get('stats')
  getSystemStats() {
    return this.adminService.getSystemStats();
  }

  @Get('activity')
  getRecentActivity(@Query('limit') limit?: string) {
    return this.adminService.getRecentActivity(limit ? parseInt(limit) : 50);
  }
}
