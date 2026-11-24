import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { AddressService } from './address.service.js';
import { AddressDto } from './dto/address.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Controller('auth/addresses')
@UseGuards(JwtAuthGuard)
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  list(@Req() req: { user: JwtPayload }) {
    return this.addressService.list(req.user.sub);
  }

  @Post()
  create(@Body() dto: AddressDto, @Req() req: { user: JwtPayload }) {
    return this.addressService.create(req.user.sub, dto);
  }

  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddressDto, @Req() req: { user: JwtPayload }) {
    return this.addressService.update(req.user.sub, id, dto);
  }

  @Patch(':id/default')
  setDefault(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.addressService.setDefault(req.user.sub, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.addressService.remove(req.user.sub, id);
  }
}
