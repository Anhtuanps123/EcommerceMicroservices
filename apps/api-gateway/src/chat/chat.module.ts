import { Module } from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service.js';
import { ChatController } from './chat.controller.js';

@Module({
  controllers: [ChatController],
  providers: [ProxyService],
})
export class ChatModule {}
