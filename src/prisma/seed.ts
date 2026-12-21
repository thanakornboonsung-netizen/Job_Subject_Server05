import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../../generated/prisma/client.js';
import { books } from '../books/books.data.js';
import { equipments } from '../equipments/equipments.data.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');
const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });

try {
  await prisma.$transaction(
    books.map((book) =>
      prisma.book.upsert({
        where: { id: book.id },
        create: book,
        update: {},
      }),
    ),
  );
  await prisma.$transaction(
    equipments.map((equipment) =>
      prisma.equipment.upsert({
        where: { id: equipment.id },
        create: {
          ...equipment,
          assetCode: `EQ-${String(equipment.id).padStart(5, '0')}`,
          stock: equipment.id === 3 ? 0 : 5,
        },
        update: {},
      }),
    ),
  );

  console.log('ข้อมูลอุปกรณ์ตั้งต้นพร้อมแล้ว', equipments.length, 'รายการ');
  console.log('ข้อมูลตั้งต้นพร้อมแล้ว', books.length, 'รายการ');
} finally {
  await prisma.$disconnect();
}
