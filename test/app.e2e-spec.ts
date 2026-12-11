import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';

// Модули читают окружение при импорте, поэтому задаём его до импорта AppModule.
process.env.JWT_SECRET ??= 'test-secret-test-secret-test-secret-1234';
process.env.DATABASE_URL ??= 'postgresql://user:pass@127.0.0.1:1/none'; // база в этих проверках не нужна
const { AppModule } = await import('../src/app.module.js');

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health is public', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
  });

  it('protected routes need a token', () => {
    return request(app.getHttpServer()).get('/api/dashboard').expect(401);
  });

  it('register validates the body', () => {
    return request(app.getHttpServer()).post('/api/auth/register').send({ email: 'nope' }).expect(400);
  });

  it('login is rate limited per email', async () => {
    const attempt = () => request(app.getHttpServer()).post('/api/auth/login').send({ email: 'x@example.com' });
    // тело невалидно (нет пароля), поэтому до базы запрос не доходит, но попытка засчитывается
    for (let i = 0; i < 10; i++) await attempt().expect(400);
    const blocked = await attempt().expect(429);
    expect(blocked.body.errorCode).toBe('too_many_requests');
  });
});
