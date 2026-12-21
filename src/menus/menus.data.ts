export type Menu = {
  id: number;
  name: string;
  shop: string;
  category: 'rice' | 'noodle' | 'drink' | 'dessert';
  price: number;
  spicyLevel: number;
};

export const menus: Menu[] = [
  {
    id: 1,
    name: 'ข้าวผัดหมู',
    shop: 'ร้านคุณยาย',
    category: 'rice',
    price: 45,
    spicyLevel: 1,
  },
  {
    id: 2,
    name: 'ก๋วยเตี๋ยวต้มยำ',
    shop: 'ก๋วยเตี๋ยวเจ๊นิด',
    category: 'noodle',
    price: 55,
    spicyLevel: 3,
  },
  {
    id: 3,
    name: 'ชาเย็น',
    shop: 'เครื่องดื่มสุขใจ',
    category: 'drink',
    price: 30,
    spicyLevel: 0,
  },
  {
    id: 4,
    name: 'ข้าวมันไก่',
    shop: 'ป้าแข',
    category: 'rice',
    price: 50,
    spicyLevel: 0,
  },
  {
    id: 5,
    name: 'บัวลอย',
    shop: 'ของหวานแม่สม',
    category: 'dessert',
    price: 35,
    spicyLevel: 0,
  },
  {
    id: 6,
    name: 'ผัดซีอิ๊วทะเล',
    shop: 'ร้านคุณยาย',
    category: 'noodle',
    price: 80,
    spicyLevel: 1,
  },
  {
    id: 7,
    name: 'น้ำส้มคั้น',
    shop: 'เครื่องดื่มสุขใจ',
    category: 'drink',
    price: 40,
    spicyLevel: 0,
  },
  {
    id: 8,
    name: 'ไอศกรีมกะทิ',
    shop: 'ของหวานแม่สม',
    category: 'dessert',
    price: 25,
    spicyLevel: 0,
  },
  {
    id: 9,
    name: 'ผัดกะเพรากุ้ง',
    shop: 'ครัวแม่จัน',
    category: 'rice',
    price: 70,
    spicyLevel: 4,
  },
  {
    id: 10,
    name: 'ราดหน้าไก่',
    shop: 'ป้าแข',
    category: 'noodle',
    price: 60,
    spicyLevel: 2,
  },
];
