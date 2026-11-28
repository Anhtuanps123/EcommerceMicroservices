import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.guard.js';
import { AvailableVouchersQuery, CreateVoucherDto, UpdateVoucherDto } from './dto/voucher.dto.js';
import { VoucherService } from './voucher.service.js';

@Controller('vouchers')
export class VoucherController {
  constructor(private readonly voucherService: VoucherService) {}

  @Get('available')
  @UseGuards(JwtAuthGuard)
  available(@Query() query: AvailableVouchersQuery, @Req() req: { user: JwtPayload }) {
    return this.voucherService.available(req.user.sub, query);
  }

  @Get('mine')
  @Roles('SELLER', 'ADMIN')
  listMine(@Req() req: { user: JwtPayload }) {
    return this.voucherService.listMine(req.user);
  }

  @Post()
  @Roles('SELLER', 'ADMIN')
  create(@Body() dto: CreateVoucherDto, @Req() req: { user: JwtPayload }) {
    return this.voucherService.create(dto, req.user);
  }

  @Patch(':id')
  @Roles('SELLER', 'ADMIN')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVoucherDto, @Req() req: { user: JwtPayload }) {
    return this.voucherService.update(id, dto, req.user);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles('SELLER', 'ADMIN')
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.voucherService.remove(id, req.user);
  }
}
