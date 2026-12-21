export type Booking = {
  id: number;
  room: 'R301' | 'R302' | 'R401' | 'R402';
  bookedBy: string;
  date: string;
  startHour: number;
  hours: number;
};

export const bookings: Booking[] = [
  {
    id: 1,
    room: 'R301',
    bookedBy: 'สมชาย ใจดี',
    date: '2026-01-12',
    startHour: 9,
    hours: 2,
  },
  {
    id: 2,
    room: 'R302',
    bookedBy: 'กานดา มีสุข',
    date: '2026-01-13',
    startHour: 10,
    hours: 1,
  },
  {
    id: 3,
    room: 'R401',
    bookedBy: 'ธนากร วงศ์ดี',
    date: '2026-01-14',
    startHour: 13,
    hours: 3,
  },
  {
    id: 4,
    room: 'R402',
    bookedBy: 'พิมพ์ใจ สุขสันต์',
    date: '2026-01-15',
    startHour: 8,
    hours: 4,
  },
  {
    id: 5,
    room: 'R301',
    bookedBy: 'วิชัย เก่งกล้า',
    date: '2026-01-16',
    startHour: 14,
    hours: 2,
  },
  {
    id: 6,
    room: 'R302',
    bookedBy: 'ปวีณา รุ่งเรือง',
    date: '2026-01-17',
    startHour: 11,
    hours: 2,
  },
  {
    id: 7,
    room: 'R401',
    bookedBy: 'ชยพล แสงทอง',
    date: '2026-01-18',
    startHour: 9,
    hours: 1,
  },
  {
    id: 8,
    room: 'R402',
    bookedBy: 'อรุณี แจ่มใส',
    date: '2026-01-19',
    startHour: 15,
    hours: 3,
  },
  {
    id: 9,
    room: 'R301',
    bookedBy: 'สิทธิชัย กล้าหาญ',
    date: '2026-01-20',
    startHour: 8,
    hours: 2,
  },
  {
    id: 10,
    room: 'R302',
    bookedBy: 'กิตติวรรณ มั่นคง',
    date: '2026-01-21',
    startHour: 17,
    hours: 1,
  },
];
