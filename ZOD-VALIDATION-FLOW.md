# คำอธิบายการตรวจสอบข้อมูลด้วย Zod

เอกสารนี้อธิบายลำดับการทำงานของ API, ปัญหาในโค้ดเดิม และแนวทางที่ปรับปรุงในโปรเจกต์ NestJS นี้

## ภาพรวม Flow ของ request

ตัวอย่าง: `POST /v1/books`

```text
ผู้เรียก API
  │ ส่ง JSON
  ▼
NestJS จับคู่ route /v1/books
  │
  ▼
ZodValidationPipe ตรวจด้วย CreateBookSchema
  ├─ ไม่ผ่าน ──> สร้าง BadRequestException (HTTP 400)
  │              มี statusCode, message และ errors
  │
  └─ ผ่าน ─────> ส่ง result.data ที่ผ่านการตรวจแล้ว
                 │
                 ▼
             BooksController
                 │ เรียก BooksService
                 ▼
             สร้าง/อ่าน/แก้ไขข้อมูล แล้วตอบกลับ
```

ใน `GET` ที่รับ query ก็ทำงานในลำดับเดียวกัน เช่น `GET /v1/books?page=2&limit=5`:

1. NestJS สร้าง object จาก query string
2. `ZodValidationPipe` ส่ง object ให้ `QueryBooksSchema`
3. Zod แปลง `page` และ `limit` จากข้อความเป็นตัวเลข ตรวจขอบเขต และใส่ค่าเริ่มต้นหากไม่ได้ส่งมา
4. Controller รับ query ที่ผ่านการตรวจแล้ว จึงส่งค่าที่มีชนิดและรูปแบบถูกต้องให้ Service

`GET /v1/books/:id` ยังคงใช้ NestJS `ParseIntPipe` สำหรับแปลง `id` เป็นจำนวนเต็ม ไม่ได้เปลี่ยนรูปแบบ error ของ route parameter ตามข้อกำหนด

## หน้าที่ของไฟล์หลัก

### Custom pipe

[src/common/pipes/zod-validation.pipe.ts](./src/common/pipes/zod-validation.pipe.ts) รับ schema เข้ามาใน constructor แล้วเรียก `safeParse()`:

- ถ้าข้อมูลไม่ผ่าน จะแปลง Zod issues เป็นรายการ `errors` และโยน `BadRequestException`
- ถ้าผ่าน จะคืน `result.data` ไม่ใช่ข้อมูลดิบ ทำให้ค่าที่ Zod แปลงหรือ trim แล้วถูกส่งต่อไปยัง Controller

### Books

- [src/books/schemas/book.schema.ts](./src/books/schemas/book.schema.ts) กำหนดกฎสำหรับการสร้าง แก้ไข ค้นหา และแบ่งหน้า
- [src/books/books.controller.ts](./src/books/books.controller.ts) ผูก schema เข้ากับ `@Body()` และ `@Query()` แล้วส่งค่าที่ตรวจแล้วให้ `BooksService`
- `CreateBookSchema` กำหนดชนิดและขอบเขตของ title, author, category, price และ year
- `QueryBooksSchema` แปลง page/limit เป็นตัวเลข กำหนดค่าเริ่มต้นเป็น 1/10 และจำกัด limit ไม่เกิน 50
- `UpdateBookSchema` อนุญาตให้ส่งเฉพาะบาง field แต่ปฏิเสธ body ว่างและ field ที่ไม่รู้จัก เช่น `id`

### โดเมนเพิ่มเติม

มี schema และ controller ในรูปแบบเดียวกันสำหรับ API ที่มีอยู่ในโปรเจกต์:

- [src/equipments/schemas/equipment.schema.ts](./src/equipments/schemas/equipment.schema.ts): ตรวจ category/status, ราคา, ปี และกำหนดว่าอุปกรณ์สถานะ `repair` ต้องมี `pricePerDay` เป็น 0
- [src/menus/schemas/menu.schema.ts](./src/menus/schemas/menu.schema.ts): ตรวจชื่อร้าน หมวดหมู่ ราคา และระดับเผ็ด โดย `drink`/`dessert` ต้องมี `spicyLevel` เป็น 0
- [src/bookings/schemas/booking.schema.ts](./src/bookings/schemas/booking.schema.ts): ตรวจห้อง ผู้จอง วันที่จริงตามปฏิทิน และเวลาสิ้นสุดการจองต้องไม่เกิน 20:00

ในทั้งสามโดเมนยังใช้ Zod ตรวจทุก `@Body()` และ `@Query()` เช่นเดียวกับ books

## ส่วนที่ผิดหรือไม่เพียงพอในโค้ดเดิม

1. **DTO เดิมตรวจได้เฉพาะตอนพัฒนา ไม่ได้ตรวจ request ขณะทำงาน**  
   การประกาศ `title: string` ในคลาส DTO ไม่ได้ป้องกัน client ส่ง `title` เป็นตัวเลขหรือไม่ส่ง field มา

2. **การตรวจสอบกระจัดกระจายและไม่ครอบคลุม**  
   เดิม books ตรวจ page/limit และคำค้นด้วย `if` ใน controller แต่ create ไม่มีการตรวจ input ให้ครบ ส่วนโดเมนอื่นมี validation ใน Service ซึ่งให้ error คนละรูปแบบและมีความซ้ำซ้อน

3. **ไม่มี error format กลางสำหรับ Body และ Query**  
   เมื่อ input ผิด ผู้เรียก API ไม่ได้รับรายการ field ที่ผิดในรูปแบบเดียวกันตามสัญญา

4. **ยังไม่มีการคุม field ส่วนเกินและ PATCH ว่างอย่างชัดเจน**  
   หากไม่กรอง field ที่ client ส่งเกิน อาจเปิดทางให้แก้ข้อมูลที่ไม่ควรแก้ เช่น `id`; และ PATCH ที่เป็น `{}` ก็ไม่ควรถือว่าแก้ไขสำเร็จ

5. **กฎที่ต้องพิจารณาหลาย field ยังไม่ครบ**  
   ตัวอย่างเช่น สถานะอุปกรณ์กับราคา, หมวดหมู่อาหารกับระดับเผ็ด, และเวลาจองเริ่มต้นกับระยะเวลา

## วิธีแก้ไข

- รวมกฎ validation ไว้ใน Zod schemas แยกตามโดเมน และใช้ `z.infer` สร้าง TypeScript types จาก schema เดียวกัน ลดโอกาสที่ชนิดข้อมูลกับกฎตรวจสอบไม่ตรงกัน
- ผูก `ZodValidationPipe` ที่ parameter ของทุก `@Body()` และ `@Query()` เพื่อให้ input ถูกตรวจและแปลงก่อนเข้า Controller/Service
- ใช้ `.partial().strict().refine(...)` กับ schema ของ PATCH: field เป็น optional, ปฏิเสธ field ที่ไม่รู้จัก และบังคับให้ส่งอย่างน้อยหนึ่ง field
- ปล่อยให้ schema สำหรับ POST ตัด field ที่ไม่รู้จักออก ทำให้ `id` ที่ client ส่งมาไม่ถูกนำไปสร้างรายการ
- ย้ายการตรวจ query parameters จากเงื่อนไขใน controller ไปไว้ใน query schemas
- ปรับ [src/main.ts](./src/main.ts) ให้ตั้งค่า locale ภาษาไทยของ Zod และใช้ versioning แบบ URI; การตรวจ request ใช้ custom pipe ราย parameter เพื่อให้ได้ error format ตามโจทย์
- ปรับ API contract และข้อมูลอุปกรณ์จาก `type` เป็น `category` ให้ตรงชื่อ field ในโจทย์

## ตัวอย่างผลลัพธ์เมื่อส่งข้อมูลผิด

เมื่อส่ง `GET /v1/books?page=0` จะได้ HTTP 400 และ response ในรูปแบบนี้ (ข้อความรายละเอียดอาจต่างตาม field ที่ผิด):

```json
{
  "statusCode": 400,
  "message": "ข้อมูลที่ส่งมาไม่ถูกต้อง",
  "errors": [
    {
      "field": "page",
      "message": "page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป"
    }
  ]
}
```

สำหรับ `PATCH /v1/books/3` ที่ส่ง `{}` จะไม่ผ่านเพราะไม่มี field ให้แก้ ส่วน `{ "id": 99 }` จะไม่ผ่านทั้งกฎคีย์ที่ไม่รู้จักและกฎที่ต้องมี field ที่แก้ไขได้อย่างน้อยหนึ่งรายการ

## ไฟล์ทดสอบและวิธีรัน

- [src/books/books.http](./src/books/books.http) และ [api-contract.http](./api-contract.http) มีตัวอย่าง request ทั้งกรณีสำเร็จและกรณีผิด รวมถึงการแบ่งหน้า ค้นหา สร้าง แก้ไข ลบ และกฎเฉพาะของแต่ละโดเมน
- [test/app.e2e-spec.ts](./test/app.e2e-spec.ts) ทดสอบ response จริงของ API เช่น query ผิด, ป้องกันการกำหนด id, PATCH ว่าง, กฎข้าม field และวันที่/เวลาจอง

คำสั่งตรวจสอบ:

```text
npm.cmd run build
npm.cmd test
npm.cmd run test:e2e
npm.cmd run lint
```

ผลที่ตรวจล่าสุด: build ผ่าน, unit test ผ่าน 1 test, e2e ผ่าน 5 tests และ lint ผ่าน
