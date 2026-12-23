import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('VYBEME-API');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((s) => s.trim());

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Razorpay-Signature'],
  });

  const prefix = (process.env.API_PREFIX || '/api/v1').replace(/^\//, '');
  app.setGlobalPrefix(prefix);

  // OpenAPI / Swagger Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('VYBEME API')
    .setDescription(
      'REST API v1 for VYBEME — Premium AI-Powered Dating & Social Video Platform. Covers auth, discovery, matching, WebRTC/LiveKit calling, live streams, PK battles, party rooms, messaging, feed, atomic wallet ledger, gifts, payments, creator/agency portals, moderation, AI & admin governance.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, doc);

  const port = Number(process.env.APP_PORT || 4000);
  await app.listen(port, '0.0.0.0');
  logger.log(`VYBEME API running on http://localhost:${port}/${prefix}`);
  logger.log(`Swagger OpenAPI docs at http://localhost:${port}/api/docs`);
}

bootstrap();
