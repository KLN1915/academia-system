import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScansService } from './scans.service';
import { ScansController } from './scans.controller';
import { PrismaService } from '../../prisma.service';
import { ResultsModule } from '../results/results.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

@Module({
  imports: [ConfigModule, ResultsModule, SubscriptionsModule],
  controllers: [ScansController],
  providers: [ScansService, PrismaService],
})
export class ScansModule {}
