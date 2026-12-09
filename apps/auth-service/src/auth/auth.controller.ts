import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Redirect, Req, Res, UnauthorizedException, UseGuards, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AddressService } from './address.service.js';
import { AddressDto } from './dto/address.dto.js';
import { AuthService } from './auth.service.js';
import { FollowService } from './follow.service.js';
import { PageQueryDto } from './dto/page.dto.js';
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
  constructor(private readonly authService: AuthService, private readonly addresses: AddressService, private readonly follows: FollowService, private readonly config: ConfigService) {}

  // Gateway / Realtime kiểm tra sessionVersion + role hiện tại (thu hồi JWT cũ)
  @Get('internal/session/:id')
  session(@Param('id', ParseUUIDPipe) id: string, @Headers('x-internal-key') key?: string) {
    if (key !== this.config.getOrThrow('INTERNAL_API_KEY')) throw new UnauthorizedException();
    return this.authService.session(id);
  }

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

  // Theo dõi shop (10.8)
  @Get('follows')
  @UseGuards(JwtAuthGuard)
  listFollows(@Req() req: { user: JwtPayload }, @Query(new ValidationPipe({ transform: true })) { page, limit }: PageQueryDto) { return this.follows.list(req.user.sub, page, limit); }

  @Get('follows/:sellerId')
  @UseGuards(JwtAuthGuard)
  followStatus(@Req() req: { user: JwtPayload }, @Param('sellerId', ParseUUIDPipe) sellerId: string) { return this.follows.status(req.user.sub, sellerId); }

  @Put('follows/:sellerId')
  @UseGuards(JwtAuthGuard)
  follow(@Req() req: { user: JwtPayload }, @Param('sellerId', ParseUUIDPipe) sellerId: string) { return this.follows.follow(req.user.sub, sellerId); }

  @Delete('follows/:sellerId')
  @UseGuards(JwtAuthGuard)
  unfollow(@Req() req: { user: JwtPayload }, @Param('sellerId', ParseUUIDPipe) sellerId: string) { return this.follows.unfollow(req.user.sub, sellerId); }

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
  async google(@Res({ passthrough: true }) res: Response) {
    const { url, nonce } = await this.authService.googleAuthUrl();
    if (nonce) res.cookie('google_oauth_state', nonce, this.googleStateCookieOptions);
    return { url };
  }

  @Get('google/callback')
  @Redirect()
  async googleCallback(@Req() req: { headers: { cookie?: string } }, @Res({ passthrough: true }) res: Response, @Query('code') code?: string, @Query('state') state?: string) {
    const nonce = parseCookie(req.headers.cookie, 'google_oauth_state');
    res.clearCookie('google_oauth_state', this.googleStateCookieOptions);
    return { url: await this.authService.googleRedirectUrl(code, state, nonce) };
  }

  private get googleStateCookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.getOrThrow<string>('GOOGLE_CALLBACK_URL').startsWith('https://'),
      sameSite: 'lax' as const,
      path: '/auth/google/callback',
      maxAge: 10 * 60_000,
    };
  }
}

function parseCookie(header: string | undefined, name: string) {
  return header
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([key]) => key === name)?.[1];
}
