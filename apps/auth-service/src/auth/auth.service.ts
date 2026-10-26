import { BadRequestException, ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload, Role } from '@ecommerce/shared';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already exists');

    const user = await this.prisma.user.create({
      data: { ...dto, password: await bcrypt.hash(dto.password, 10) },
    });
    const { password: _, ...result } = user;
    return result;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user?.password || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.signToken(user);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      omit: { password: true, googleId: true },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (user) {
      const token = randomBytes(32).toString('hex');
      await this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await this.prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 15 * 60_000) },
      });
      // TODO: gửi email thay vì log
      this.logger.log(`Reset token for ${user.email}: ${token}`);
    }
    return { message: 'If the email exists, a reset link has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const resetToken = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(dto.token) } });
    if (!resetToken || resetToken.expiresAt < new Date()) throw new BadRequestException('Invalid or expired token');

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: await bcrypt.hash(dto.newPassword, 10) },
      }),
      this.prisma.passwordResetToken.deleteMany({ where: { userId: resetToken.userId } }),
    ]);
    return { message: 'Password has been reset' };
  }

  // Google OAuth 2.0
  async googleAuthUrl() {
    const state = await this.jwt.signAsync({}, { secret: this.config.getOrThrow('GOOGLE_CLIENT_SECRET'), expiresIn: '10m' });
    return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: this.config.getOrThrow('GOOGLE_CLIENT_ID'),
      redirect_uri: this.config.getOrThrow('GOOGLE_CALLBACK_URL'),
      response_type: 'code',
      scope: 'openid email profile',
      state,
    })}`;
  }

  async googleLogin(code?: string, state?: string) {
    const clientSecret = this.config.getOrThrow<string>('GOOGLE_CLIENT_SECRET');
    const validState = state && (await this.jwt.verifyAsync(state, { secret: clientSecret }).catch(() => null));
    if (!code || !validState) throw new UnauthorizedException('Invalid Google callback');

    // Exchange code → Google profile
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: this.config.getOrThrow('GOOGLE_CLIENT_ID'),
        client_secret: clientSecret,
        redirect_uri: this.config.getOrThrow('GOOGLE_CALLBACK_URL'),
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new UnauthorizedException('Google login failed');
    const { access_token } = await tokenRes.json();
    const profile = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { authorization: `Bearer ${access_token}` },
    }).then((res) => res.json());
    if (!profile.email_verified) throw new UnauthorizedException('Google email not verified');

    // Link existing account by email or create new one
    const user = await this.prisma.user.upsert({
      where: { email: profile.email },
      update: { googleId: profile.sub },
      create: { email: profile.email, googleId: profile.sub, fullName: profile.name },
    });
    return this.signToken(user);
  }

  private async signToken(user: { id: string; email: string; role: Role }) {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload) };
  }
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
