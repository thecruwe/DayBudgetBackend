import 'dotenv/config'; // первым: .env должен загрузиться до того, как модули прочитают process.env
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // На Render перед приложением стоит прокси. Без этой настройки все клиенты видны с одного IP прокси,
  // и лимит попыток входа делился бы на всех. Значение — сколько прокси-хопов доверять.
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));

  app.setGlobalPrefix('api');
  // Проверяет тело/параметры запросов по zod-схемам из @Body({ schema }) и т.п.
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCors({
    // адрес(а) фронта через запятую; без значения разрешены все (удобно локально)
    origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) ?? true,
  });
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
