import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, type Equipment } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateEquipmentDto,
  UpdateEquipmentDto,
} from './schemas/equipment.schema.js';

@Injectable()
export class EquipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    category: string | undefined,
    status: string | undefined,
    page: number,
    limit: number,
  ) {
    const where: Prisma.EquipmentWhereInput = {};
    if (category) where.category = category;
    if (status) where.status = status;

    return this.prisma.$transaction(async (tx) => {
      const total = await tx.equipment.count({ where });
      const totalPages = Math.ceil(total / limit);
      const rows =
        page > totalPages
          ? []
          : await tx.equipment.findMany({
              where,
              skip: (page - 1) * limit,
              take: limit,
              orderBy: { id: 'asc' },
            });

      return {
        data: rows.map((item) => this.toResponse(item)),
        meta: { page, limit, total, totalPages },
      };
    });
  }

  async search(q: string) {
    const rows = await this.prisma.equipment.findMany({
      where: { name: { contains: q } },
      orderBy: { id: 'asc' },
    });
    return rows.map((item) => this.toResponse(item));
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    return this.toResponse(item);
  }

  async create(dto: CreateEquipmentDto) {
    try {
      const item = await this.prisma.equipment.create({ data: dto });
      return this.toResponse(item);
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: number, dto: UpdateEquipmentDto) {
    try {
      const item = await this.prisma.equipment.update({
        where: { id },
        data: dto,
      });
      return this.toResponse(item);
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.equipment.delete({ where: { id } });
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  private toResponse(item: Equipment) {
    return { ...item, pricePerDay: item.pricePerDay.toNumber() };
  }

  private handlePrismaError(error: unknown, id?: number): never {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      throw error;
    }

    if (error.code === 'P2025' && id !== undefined) {
      throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    }

    if (error.code === 'P2002') {
      throw new ConflictException({
        statusCode: 409,
        message: 'ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว',
        errors: [{ field: 'assetCode', message: 'รหัสอุปกรณ์นี้ถูกใช้ไปแล้ว' }],
      });
    }

    throw error;
  }
  async borrow(id: number) {
    const result = await this.prisma.equipment.updateMany({
      where: { id, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (result.count === 0) {
      const item = await this.prisma.equipment.findUnique({
        where: { id },
        select: { id: true },
      });

      if (!item) throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
      throw new BadRequestException('อุปกรณ์คงเหลือ 0 ไม่สามารถยืมได้');
    }

    return this.findOne(id);
  }
}
