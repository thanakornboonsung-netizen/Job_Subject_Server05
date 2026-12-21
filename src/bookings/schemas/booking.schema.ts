import { z } from 'zod';

export const BookingRoomSchema = z.enum(['R301', 'R302', 'R401', 'R402']);

const isRealDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return true;
  const [year, month, day] = value.split('-').map(Number);
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    year < 1
  )
    return false;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const BookingFields = {
  room: BookingRoomSchema,
  bookedBy: z.string().trim().min(1).max(80),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD')
    .refine(isRealDate, 'ไม่มีวันที่นี้อยู่จริงในปฏิทิน'),
  startHour: z.number().int().min(8).max(18),
  hours: z.number().int().min(1).max(4),
};

const validateEndHour = (data: { startHour?: number; hours?: number }) =>
  data.startHour === undefined ||
  data.hours === undefined ||
  data.startHour + data.hours <= 20;

export const CreateBookingSchema = z
  .object(BookingFields)
  .refine(validateEndHour, {
    message: 'เวลาสิ้นสุดการจองต้องไม่เกิน 20 นาฬิกา',
    path: ['hours'],
  });

export const UpdateBookingSchema = z
  .object(BookingFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'ต้องระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 เขตข้อมูล',
  })
  .refine(validateEndHour, {
    message: 'เวลาสิ้นสุดการจองต้องไม่เกิน 20 นาฬิกา',
    path: ['hours'],
  });

export const QueryBookingsSchema = z.object({
  room: BookingRoomSchema.optional(),
  date: BookingFields.date.optional(),
  page: z.coerce.number().int('page ต้องเป็นจำนวนเต็ม').min(1).default(1),
  limit: z.coerce
    .number()
    .int('limit ต้องเป็นจำนวนเต็ม')
    .min(1)
    .max(50)
    .default(10),
});

export const SearchBookingsSchema = z.object({
  q: z
    .string({ error: 'ต้องระบุคำค้น q ใน Query String' })
    .trim()
    .min(1, 'ต้องระบุคำค้น q ใน Query String'),
});

export type CreateBookingDto = z.infer<typeof CreateBookingSchema>;
export type UpdateBookingDto = z.infer<typeof UpdateBookingSchema>;
export type QueryBookingsDto = z.infer<typeof QueryBookingsSchema>;
export type SearchBookingsDto = z.infer<typeof SearchBookingsSchema>;
