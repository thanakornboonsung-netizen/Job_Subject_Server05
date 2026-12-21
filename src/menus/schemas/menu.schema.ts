import { z } from 'zod';

export const MenuCategorySchema = z.enum([
  'rice',
  'noodle',
  'drink',
  'dessert',
]);

const MenuFields = {
  name: z.string().trim().min(1).max(120),
  shop: z.string().trim().min(1).max(60),
  category: MenuCategorySchema,
  price: z.number().int().min(10).max(500),
  spicyLevel: z.number().int().min(0).max(5),
};

const validateSpicyLevel = (data: {
  category?: z.infer<typeof MenuCategorySchema>;
  spicyLevel?: number;
}) =>
  !['drink', 'dessert'].includes(data.category ?? '') || data.spicyLevel === 0;

export const CreateMenuSchema = z
  .object(MenuFields)
  .refine(validateSpicyLevel, {
    message: "หมวดหมู่ 'drink' และ 'dessert' ต้องมี spicyLevel เป็น 0",
    path: ['spicyLevel'],
  });

export const UpdateMenuSchema = z
  .object(MenuFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine(validateSpicyLevel, {
    message: "หมวดหมู่ 'drink' และ 'dessert' ต้องมี spicyLevel เป็น 0",
    path: ['spicyLevel'],
  });

export const QueryMenusSchema = z.object({
  category: MenuCategorySchema.optional(),
  shop: z.string().optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int('page ต้องเป็นจำนวนเต็ม').min(1).default(1),
  limit: z.coerce
    .number()
    .int('limit ต้องเป็นจำนวนเต็ม')
    .min(1)
    .max(50)
    .default(10),
});

export const SearchMenusSchema = z.object({
  q: z
    .string({ error: 'ต้องระบุคำค้น q ใน Query String' })
    .trim()
    .min(1, 'ต้องระบุคำค้น q ใน Query String'),
});

export type CreateMenuDto = z.infer<typeof CreateMenuSchema>;
export type UpdateMenuDto = z.infer<typeof UpdateMenuSchema>;
export type QueryMenusDto = z.infer<typeof QueryMenusSchema>;
export type SearchMenusDto = z.infer<typeof SearchMenusSchema>;
