import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.guard.js';
import { CreateReturnDto, ReturnQuery, UpdateReturnStatusDto } from './dto/return.dto.js';
import { ReturnService } from './return.service.js';

@Controller('returns')
export class ReturnController {
  constructor(private readonly returnService: ReturnService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateReturnDto, @Req() req: { user: JwtPayload }) {
    return this.returnService.create(dto, req.user.sub);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  list(@Query() query: ReturnQuery, @Req() req: { user: JwtPayload }) {
    return this.returnService.list(query, req.user, 'buyer');
  }

  @Get('seller')
  @Roles('SELLER', 'ADMIN')
  listSeller(@Query() query: ReturnQuery, @Req() req: { user: JwtPayload }) {
    return this.returnService.list(query, req.user, 'seller');
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.returnService.findOne(id, req.user);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateReturnStatusDto, @Req() req: { user: JwtPayload }) {
    return this.returnService.updateStatus(id, dto, req.user);
  }
}
