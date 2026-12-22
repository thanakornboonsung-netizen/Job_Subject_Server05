import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { VersioningType } from '@nestjs/common';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('validates books query parameters and returns structured errors', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/books?page=0')
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'page' })]),
    );
  });

  it('strips client-supplied book ids and rejects empty or unknown PATCH fields', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/books')
      .send({
        id: 1,
        title: 'หนังสือทดสอบ',
        author: 'ผู้ทดสอบ',
        category: 'programming',
        price: 250,
        year: 2568,
      })
      .expect(201);
    expect(created.body.id).toBeGreaterThan(1);

    const emptyPatch = await request(app.getHttpServer())
      .patch('/v1/books/3')
      .send({})
      .expect(400);
    expect(emptyPatch.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'body' })]),
    );

    const idPatch = await request(app.getHttpServer())
      .patch('/v1/books/3')
      .send({ id: 99 })
      .expect(400);
    expect(idPatch.body.errors).toHaveLength(2);
  });

  it('enforces equipment and menu cross-field rules', async () => {
    await request(app.getHttpServer())
      .post('/v1/equipments')
      .send({
        name: 'อุปกรณ์ซ่อม',
        category: 'projector',
        status: 'repair',
        pricePerDay: 100,
        year: 2568,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/menus')
      .send({
        name: 'ชาเผ็ด',
        shop: 'ร้านทดสอบ',
        category: 'drink',
        price: 50,
        spicyLevel: 1,
      })
      .expect(400);
  });

  it('rejects invalid booking dates and end times', async () => {
    await request(app.getHttpServer())
      .get('/v1/bookings?date=2026-02-31')
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/bookings')
      .send({
        room: 'R301',
        bookedBy: 'ผู้ทดสอบ',
        date: '2026-02-10',
        startHour: 18,
        hours: 3,
      })
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});
