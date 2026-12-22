import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { ChatController } from './chat.controller.js';
import { ChatEventsService } from './chat-events.service.js';
import { ChatService } from './chat.service.js';
import { AiChatController } from './ai-chat.controller.js';
import { AiChatService } from './ai-chat.service.js';

@Module({
  imports: [RealtimeModule],
  controllers: [ChatController, AiChatController],
  providers: [ChatService, ChatEventsService, AiChatService],
})
export class ChatModule {}
