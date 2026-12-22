import { Module } from '@nestjs/common';
import { EquipmentsController } from './equipments.controller.js';
import { EquipmentsService } from './equipments.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  controllers: [EquipmentsController],
  providers: [EquipmentsService],
  imports: [PrismaModule],
})
export class EquipmentsModule {}
