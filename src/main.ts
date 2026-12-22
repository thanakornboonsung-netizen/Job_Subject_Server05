import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';

import { z } from 'zod';
import { VersioningType } from '@nestjs/common';

async function bootstrap() {
  z.config(z.locales.th());
  const app = await NestFactory.create(AppModule);
  app.enableVersioning({ type: VersioningType.URI });
  await app.listen(3000);
}

void bootstrap();
