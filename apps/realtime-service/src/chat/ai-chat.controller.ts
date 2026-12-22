import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiChatService } from './ai-chat.service.js';
import { AskAiDto } from './ai-chat.dto.js';

@Controller('chat/ai')
@UseGuards(JwtAuthGuard)
export class AiChatController {
  constructor(private readonly chat: AiChatService) {}

  @Get('messages')
  messages(@Req() req: { user: JwtPayload }) {
    return this.chat.messages(req.user.sub);
  }

  @Post('messages')
  ask(@Req() req: { user: JwtPayload }, @Body() dto: AskAiDto) {
    return this.chat.ask(req.user.sub, dto);
  }
}
