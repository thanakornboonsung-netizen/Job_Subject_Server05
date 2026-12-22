# สรุปการทำข้อ 7.2: ระบบยืมอุปกรณ์ด้วย Prisma

วันที่สรุป: 21 ธันวาคม 2026

เอกสารนี้สรุปสิ่งที่ทำในโปรเจกต์ `Job_Subject_Server03-main` สำหรับข้อ 7.2 ทั้งตำแหน่งไฟล์ ลำดับการทำงาน วิธีทดสอบ และปัญหาที่พบ

## 1. เป้าหมายของงาน

ทำระบบอุปกรณ์ให้ใช้ฐานข้อมูล MySQL ผ่าน Prisma แทนข้อมูลในหน่วยความจำ โดยรองรับ:

- ชื่ออุปกรณ์ไม่ว่างและยาวไม่เกิน 120 ตัวอักษร
- `assetCode` ยาวไม่เกิน 20 ตัวอักษรและไม่ซ้ำ
- ราคา `pricePerDay` เป็น Decimal 2 ตำแหน่งและไม่ติดลบ
- `stock` เป็นจำนวนเต็มไม่ติดลบ
- ถ้าสร้างอุปกรณ์ด้วย `assetCode` ซ้ำ ให้ตอบ HTTP 409 และระบุ field `assetCode`
- ถ้ายืมอุปกรณ์ที่ stock เป็น 0 ให้ตอบ HTTP 400 พร้อมข้อความอธิบาย

เก็บ `status` และ `year` ไว้ด้วย เพื่อรักษาข้อมูลและพฤติกรรมเดิมของโมดูลอุปกรณ์ในโปรเจกต์

## 2. เพิ่ม Equipment model และสร้าง migrations

### ตำแหน่ง

- Schema: [prisma/schema.prisma](prisma/schema.prisma)
- Migration สร้างตาราง: [20261220170932_create_equipments/migration.sql](prisma/migrations/20261220170932_create_equipments/migration.sql)
- Migration เพิ่ม assetCode: [20261220172200_add_asset_code/migration.sql](prisma/migrations/20261220172200_add_asset_code/migration.sql)

### วิธีทำ

1. เพิ่ม model `Equipment` โดยกำหนด `name`, `category`, `status`, `pricePerDay`, `year` และ `stock` แล้ว map ตารางเป็น `equipments`
2. สร้าง migration แรกเพื่อสร้างตารางโดยยังไม่ใส่ `assetCode`
3. เพิ่มอุปกรณ์ 10 รายการในฐานข้อมูลก่อน
4. เพิ่ม `assetCode String @unique @db.VarChar(20)` ใน Prisma schema
5. สร้าง migration ที่สองด้วย `--create-only` แล้วแก้ SQL ให้ทำตามลำดับ:
   - เพิ่ม `assetCode` เป็น nullable ชั่วคราว
   - เติมรหัสไม่ซ้ำให้แถวเดิมด้วย `EQ-` ตามด้วย ID 5 หลัก
   - เปลี่ยนเป็น `NOT NULL`
   - สร้าง unique index
6. Apply migration และ generate Prisma Client

คำสั่งหลัก:

```powershell
npx prisma migrate dev --name create_equipments
npx prisma db seed
npx prisma migrate dev --name add_asset_code --create-only
npx prisma migrate dev
npx prisma generate
```

## 3. Seed ข้อมูลอุปกรณ์

### ตำแหน่ง

- Seed: [src/prisma/seed.ts](src/prisma/seed.ts)
- ข้อมูลอุปกรณ์: [src/equipments/equipments.data.ts](src/equipments/equipments.data.ts)
- Prisma config: [prisma.config.ts](prisma.config.ts)

### วิธีทำ

เพิ่มการ seed อุปกรณ์ด้วย `prisma.equipment.upsert()` โดยใช้ ID คงที่ เพื่อให้รันซ้ำได้โดยไม่เพิ่มแถวซ้ำ เพิ่ม `assetCode` รูปแบบ `EQ-00001` และกำหนด stock ให้ ID 3 เป็น 0 เพื่อใช้ทดสอบกรณียืมไม่ได้

การใช้ `update: {}` หมายถึง seed รอบถัดไปจะไม่เขียนทับข้อมูลที่มีอยู่แล้ว

## 4. เชื่อม NestJS กับ Prisma

### ตำแหน่ง

- Module: [src/equipments/equipments.module.ts](src/equipments/equipments.module.ts)
- Service: [src/equipments/equipments.service.ts](src/equipments/equipments.service.ts)
- Controller: [src/equipments/equipments.controller.ts](src/equipments/equipments.controller.ts)

เพิ่ม `PrismaModule` ใน `EquipmentsModule` เพื่อให้ `PrismaService` ถูก inject เข้า service ได้ จากนั้นเปลี่ยน CRUD จากการอ่าน/เขียน array ในหน่วยความจำเป็น Prisma queries

Service แปลง `pricePerDay` จาก Prisma Decimal กลับเป็น number ใน response และจัดการ Prisma errors:

- `P2002` (unique constraint) แปลงเป็น HTTP 409 พร้อม `errors[].field = "assetCode"`
- `P2025` (ไม่พบแถว) แปลงเป็น HTTP 404

เพิ่ม `POST /v1/equipments/:id/borrow` โดยใช้ `updateMany` ที่กำหนด `stock > 0` และ decrement stock แบบ atomic เพื่อไม่ให้ stock ติดลบเมื่อมีคำขอพร้อมกัน ถ้าไม่สามารถลด stock ได้ จะตรวจต่อว่าไม่พบอุปกรณ์หรือ stock หมด:

- ไม่พบ ID: HTTP 404
- พบอุปกรณ์แต่ stock เป็น 0: HTTP 400

## 5. ตรวจสอบและ validate ข้อมูล

### ตำแหน่ง

- Validation schemas: [src/equipments/schemas/equipment.schema.ts](src/equipments/schemas/equipment.schema.ts)

เพิ่ม validation สำหรับ `assetCode`, `stock` และ `pricePerDay`:

- `assetCode`: string ไม่ว่าง ความยาวไม่เกิน 20
- `stock`: integer ตั้งแต่ 0 ขึ้นไป
- `pricePerDay`: number ตั้งแต่ 0 ถึง 5000 และมีทศนิยมได้ไม่เกิน 2 ตำแหน่ง

คง validation ของ `category`, `status`, `year` และเงื่อนไขเดิมที่อุปกรณ์สถานะ `repair` ต้องมีราคาเป็น 0

## 6. ทดสอบ API

### ตำแหน่ง

- Requests: [src/equipments/equipments.http](src/equipments/equipments.http)

ทดสอบด้วย REST Client ใน VS Code:

1. สร้างรายการโดยใช้ `assetCode` ซ้ำ เช่น `EQ-00001` — คาดหวัง HTTP 409 และ field `assetCode`
2. `POST /v1/equipments/3/borrow` — คาดหวัง HTTP 400 เนื่องจาก ID 3 ถูก seed ให้ stock เป็น 0
3. เรียก `GET` ดู stock ก่อนและหลัง `POST /v1/equipments/1/borrow` — stock หลังยืมลดลง 1
4. Restart NestJS แล้วตรวจ stock อีกครั้ง — ข้อมูลยังคงอยู่ในฐานข้อมูล

มีการทดสอบคำขอเหล่านี้ผ่านตามที่รายงานในบทสนทนา

## 7. ปัญหาที่พบและวิธีแก้

### Migration เพิ่ม required field ไม่ได้

Prisma เตือนว่าเพิ่ม `assetCode NOT NULL` ไม่ได้ เพราะตารางมีข้อมูลเดิม 10 แถวที่ยังไม่มีค่า และ unique constraint อาจล้มเหลวถ้ามีค่าซ้ำ

**วิธีแก้:** สร้าง migration ด้วย `--create-only` และแก้ SQL ให้เพิ่มคอลัมน์เป็น nullable ก่อน เติมรหัสให้แถวเดิม แล้วจึงเปลี่ยนเป็น `NOT NULL` และสร้าง unique index ตามลำดับ

### เลือกไฟล์ migration ผิด

มีการสับสนระหว่าง migrations หลายชุด ไฟล์ที่ต้องแก้คือ `migration.sql` ใต้โฟลเดอร์ `20261220172200_add_asset_code` ไม่ใช่ migration สร้างหนังสือหรือ migration สร้างตารางอุปกรณ์

### Seed ต้องมี assetCode หลัง schema เปลี่ยน

เมื่อ `assetCode` กลายเป็น required แล้ว `create` ใน seed ต้องใส่ `assetCode` ด้วย

**วิธีแก้:** กำหนดรหัสคงที่จาก ID เช่น `EQ-${String(equipment.id).padStart(5, '0')}` ใน `create` ของ `upsert`

### HTTP request สองกรณีปะปนกัน

คำขอทดสอบรหัสซ้ำต้องเป็น `POST {{baseUrl}}` พร้อม JSON ส่วนคำขอยืม stock ศูนย์คือ `POST {{baseUrl}}/3/borrow` โดยไม่ต้องส่ง body

**วิธีแก้:** แยกเป็นคนละ request block ใน `equipments.http`

### ชื่อไฟล์ HTTP สะกดผิดชั่วคราว

ชื่อไฟล์เคยเป็น `equiments.http` ซึ่งตกตัว `p` และเปลี่ยนเป็น `equipments.http` แล้ว

### Type-aware lint ถูก Windows บล็อก

`npm run lint` เริ่มทำงานแต่ Windows Application Control บล็อก `node_modules/@oxlint-tsgolint/win32-x64/tsgolint.exe` ทำให้เกิด `spawnSync ... UNKNOWN`

**ผลกระทบ:** นี่ไม่ใช่ lint diagnostic จาก source code จึงยังสรุปผล lint ไม่ได้ ไม่ควรปิดหรือหลบเลี่ยงนโยบายความปลอดภัย ให้ผู้ดูแลระบบอนุมัติ helper ตามนโยบาย หรือรันใน environment ที่ได้รับอนุญาต

## 8. ผลตรวจสอบล่าสุด

- `npm run build`: ผ่านตามที่รายงาน
- API tests ผ่านตามที่รายงาน: unique conflict, stock 0, stock decrement และ persistence หลัง restart
- `npm test`: ผ่าน 1 test แต่เป็น `src/app.controller.spec.ts` ซึ่งเป็น test ตัวอย่าง ไม่ใช่ test เฉพาะ Equipment
- `npm run lint`: ยืนยันผลไม่ได้ เนื่องจาก Windows Application Control บล็อก helper ตามรายละเอียดข้างต้น

