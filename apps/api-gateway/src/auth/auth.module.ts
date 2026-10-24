import { Module } from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service.js';
import { AuthController } from './auth.controller.js';

@Module({
  controllers: [AuthController],
  providers: [ProxyService],
})
export class AuthModule {}
