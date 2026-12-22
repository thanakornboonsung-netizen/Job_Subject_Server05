import { z } from 'zod';

export const EquipmentCategorySchema = z.enum([
  'camera',
  'laptop',
  'sensor',
  'projector',
]);
export const EquipmentStatusSchema = z.enum([
  'available',
  'borrowed',
  'repair',
]);

const EquipmentFields = {
  name: z.string().trim().min(1).max(120),
  assetCode: z.string().trim().min(1).max(20),
  category: EquipmentCategorySchema,
  status: EquipmentStatusSchema,
  pricePerDay: z
    .number()
    .min(0)
    .max(5000)
    .refine((value) => /^\d+(\.\d{1,2})?$/.test(value.toString()), {
      message: 'pricePerDay ต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง',
    }),
  stock: z.number().int().min(0),
  year: z.number().int().min(2550).max(2569),
};

export const CreateEquipmentSchema = z
  .object(EquipmentFields)
  .refine((data) => data.status !== 'repair' || data.pricePerDay === 0, {
    message: "อุปกรณ์ที่มี status เป็น 'repair' ต้องมี pricePerDay เป็น 0",
    path: ['pricePerDay'],
  });

export const UpdateEquipmentSchema = z
  .object(EquipmentFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine((data) => data.status !== 'repair' || data.pricePerDay === 0, {
    message: "อุปกรณ์ที่มี status เป็น 'repair' ต้องมี pricePerDay เป็น 0",
    path: ['pricePerDay'],
  });

export const QueryEquipmentsSchema = z.object({
  category: EquipmentCategorySchema.optional(),
  status: EquipmentStatusSchema.optional(),
  page: z.coerce.number().int('page ต้องเป็นจำนวนเต็ม').min(1).default(1),
  limit: z.coerce
    .number()
    .int('limit ต้องเป็นจำนวนเต็ม')
    .min(1)
    .max(50)
    .default(10),
});

export const SearchEquipmentsSchema = z.object({
  q: z
    .string({ error: 'ต้องระบุคำค้น q ใน Query String' })
    .trim()
    .min(1, 'ต้องระบุคำค้น q ใน Query String'),
});

export type CreateEquipmentDto = z.infer<typeof CreateEquipmentSchema>;
export type UpdateEquipmentDto = z.infer<typeof UpdateEquipmentSchema>;
export type QueryEquipmentsDto = z.infer<typeof QueryEquipmentsSchema>;
export type SearchEquipmentsDto = z.infer<typeof SearchEquipmentsSchema>;
