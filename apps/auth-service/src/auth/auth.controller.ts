import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Redirect, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { AddressService } from './address.service.js';
import { AddressDto } from './dto/address.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { ChangePasswordDto, ForgotPasswordDto, ResetPasswordDto } from './dto/password.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UpdateRoleDto } from './dto/role.dto.js';
import { UsersQueryDto } from './dto/users.dto.js';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { Roles } from './roles.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService, private readonly addresses: AddressService) {}

  @Get('addresses')
  @UseGuards(JwtAuthGuard)
  listAddresses(@Req() req: { user: JwtPayload }) { return this.addresses.list(req.user.sub); }

  @Post('addresses')
  @UseGuards(JwtAuthGuard)
  createAddress(@Req() req: { user: JwtPayload }, @Body() dto: AddressDto) { return this.addresses.create(req.user.sub, dto); }

  @Get('addresses/:id')
  @UseGuards(JwtAuthGuard)
  getAddress(@Req() req: { user: JwtPayload }, @Param('id', ParseUUIDPipe) id: string) { return this.addresses.findOne(req.user.sub, id); }

  @Put('addresses/:id')
  @UseGuards(JwtAuthGuard)
  updateAddress(@Req() req: { user: JwtPayload }, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddressDto) { return this.addresses.update(req.user.sub, id, dto); }

  @Patch('addresses/:id/default')
  @UseGuards(JwtAuthGuard)
  defaultAddress(@Req() req: { user: JwtPayload }, @Param('id', ParseUUIDPipe) id: string) { return this.addresses.setDefault(req.user.sub, id); }

  @Delete('addresses/:id')
  @UseGuards(JwtAuthGuard)
  deleteAddress(@Req() req: { user: JwtPayload }, @Param('id', ParseUUIDPipe) id: string) { return this.addresses.remove(req.user.sub, id); }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: { user: JwtPayload }) {
    return this.authService.me(req.user.sub);
  }

  @Post('become-seller')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  becomeSeller(@Req() req: { user: JwtPayload }) {
    return this.authService.becomeSeller(req.user.sub);
  }

  @Get('users')
  findUsers(@Query(new ValidationPipe({ transform: true })) query: UsersQueryDto) {
    return this.authService.findUsers(query.ids);
  }

  @Get('users/:id')
  findUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.authService.findUser(id);
  }

  @Patch('users/:id/role')
  @Roles('ADMIN')
  updateRole(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto, @Req() req: { user: JwtPayload }) {
    return this.authService.updateRole(id, dto.role, req.user.sub);
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Patch('password')
  @UseGuards(JwtAuthGuard)
  changePassword(@Body() dto: ChangePasswordDto, @Req() req: { user: JwtPayload }) {
    return this.authService.changePassword(req.user.sub, dto);
  }

  @Get('google')
  @Redirect()
  async google() {
    return { url: await this.authService.googleAuthUrl() };
  }

  @Get('google/callback')
  @Redirect()
  async googleCallback(@Query('code') code?: string, @Query('state') state?: string) {
    return { url: await this.authService.googleRedirectUrl(code, state) };
  }
}
