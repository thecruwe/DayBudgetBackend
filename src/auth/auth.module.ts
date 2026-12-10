import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from '../users/users.module.js';
import { authThrottlerOptions } from './auth-throttler.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

@Module({
  // Счётчики попыток хранятся в памяти процесса: для одного инстанса на Render этого достаточно
  imports: [UsersModule, ThrottlerModule.forRoot(authThrottlerOptions)],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth],
})
export class AuthModule {}
