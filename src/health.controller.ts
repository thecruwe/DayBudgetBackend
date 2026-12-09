import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

/** Для хостинга: проверка, что приложение живо. */
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  health() {
    return { status: 'ok' };
  }
}
