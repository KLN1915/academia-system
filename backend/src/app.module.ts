import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service';
import { AuthModule } from './modules/auth/auth.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { UsersModule } from './modules/users/users.module';
import { PlansModule } from './modules/plans/plans.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { StudentsModule } from './modules/students/students.module';
import { ExamsModule } from './modules/exams/exams.module';
import { ResultsModule } from './modules/results/results.module';
import { ScansModule } from './modules/scans/scans.module';
import { AdminModule } from './modules/admin/admin.module';
import { ExportsModule } from './modules/exports/exports.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    CompaniesModule,
    UsersModule,
    PlansModule,
    SubscriptionsModule,
    StudentsModule,
    ExamsModule,
    ResultsModule,
    ScansModule,
    AdminModule,
    ExportsModule,
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
