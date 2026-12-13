import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { ChatController } from './chat.controller.js';
import { ChatEventsService } from './chat-events.service.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [RealtimeModule],
  controllers: [ChatController],
  providers: [ChatService, ChatEventsService],
})
export class ChatModule {}
