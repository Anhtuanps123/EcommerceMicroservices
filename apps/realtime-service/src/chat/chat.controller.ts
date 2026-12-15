import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';
import { ConversationQuery, MessageQuery, OpenConversationDto, SendMessageDto } from './dto/chat.dto.js';

type AuthRequest = { user: JwtPayload };

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('unread')
  unread(@Req() req: AuthRequest) {
    return this.chat.unread(req.user.sub);
  }

  @Get('conversations')
  list(@Query() query: ConversationQuery, @Req() req: AuthRequest) {
    return this.chat.list(req.user.sub, query);
  }

  @Post('conversations')
  @HttpCode(200)
  open(@Body() dto: OpenConversationDto, @Req() req: AuthRequest) {
    return this.chat.open(req.user.sub, dto);
  }

  @Get('conversations/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.chat.findOne(req.user.sub, id);
  }

  @Get('conversations/:id/messages')
  messages(@Param('id', ParseUUIDPipe) id: string, @Query() query: MessageQuery, @Req() req: AuthRequest) {
    return this.chat.messages(req.user.sub, id, query);
  }

  @Post('conversations/:id/messages')
  send(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SendMessageDto, @Req() req: AuthRequest) {
    return this.chat.send(req.user.sub, id, dto);
  }

  @Post('conversations/:id/read')
  @HttpCode(200)
  read(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.chat.read(req.user.sub, id);
  }
}
