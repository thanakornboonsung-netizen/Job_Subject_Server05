import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QueryRestaurantDto } from './restaurant.schema.js';

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ page, limit, province, foodType }: QueryRestaurantDto) {
    const where = {
      ...(province ? { district: { province: { name: province } } } : {}),
      ...(foodType
        ? { foodTypes: { some: { foodType: { name: foodType } } } }
        : {}),
    };

    const total = await this.prisma.restaurant.count({ where });
    const totalPages = Math.ceil(total / limit);
    const data =
      page > totalPages
        ? []
        : await this.prisma.restaurant.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { id: 'asc' },
            select: {
              id: true,
              nameTh: true,
              nameEn: true,
              district: {
                select: { name: true, province: { select: { name: true } } },
              },
              foodTypes: { select: { foodType: { select: { name: true } } } },
              _count: { select: { michelinAwards: true } },
            },
          });

    return {
      data: data.map((r) => ({
        id: r.id,
        nameTh: r.nameTh,
        nameEn: r.nameEn,
        district: r.district.name,
        province: r.district.province.name,
        foodTypes: r.foodTypes.map((f) => f.foodType.name),
        michelinCount: r._count.michelinAwards,
      })),
      meta: { page, limit, total, totalPages },
    };
  }

  async findOne(id: number) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        district: {
          select: {
            name: true,
            province: {
              select: { name: true, region: { select: { name: true } } },
            },
          },
        },
      },
    });
    if (!restaurant) throw new NotFoundException(`ไม่พบร้านอาหารรหัส ${id}`);

    const { district, ...rest } = restaurant;
    return {
      ...rest,
      district: district.name,
      province: district.province.name,
      region: district.province.region.name,
    };
  }

  async deleteProvince(id: number): Promise<void> {
    try {
      await this.prisma.province.delete({ where: { id } });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new ConflictException({
        statusCode: 409,
        message: 'ลบไม่ได้เพราะมีข้อมูลอื่นอ้างถึงอยู่',
        errors: [{ field: 'id', message: 'ยังมีข้อมูลในตารางอื่นอ้างถึงแถวนี้' }],
      });
    }

    throw error;
  }
  private buildWhere({
    province,
    foodType,
    q,
    michelinOnly,
  }: QueryRestaurantDto) {
    return {
      ...(province ? { district: { province: { name: province } } } : {}),
      ...(foodType
        ? { foodTypes: { some: { foodType: { name: foodType } } } }
        : {}),
      ...(q ? { nameTh: { startsWith: q } } : {}),
      ...(michelinOnly ? { michelinAwards: { some: {} } } : {}),
    };
  }
}
