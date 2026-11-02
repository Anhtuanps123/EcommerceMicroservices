import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, UnauthorizedException } from '@nestjs/common';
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
export class AuthService implements OnApplicationBootstrap {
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

  // Thông tin public (tên shop / người mua), không trả email
  async findUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findUsers(ids: string[]) {
    return this.prisma.user.findMany({ where: { id: { in: ids } }, select: publicUser });
  }

  // Role: BUYER tự lên SELLER (trả token mới mang role mới), ADMIN đổi role người khác
  async becomeSeller(userId: string) {
    const { count } = await this.prisma.user.updateMany({ where: { id: userId, role: 'BUYER' }, data: { role: 'SELLER' } });
    if (!count) throw new BadRequestException('Only BUYER can become SELLER');
    return this.signToken(await this.prisma.user.findUniqueOrThrow({ where: { id: userId } }));
  }

  async updateRole(userId: string, role: Role, adminId: string) {
    if (userId === adminId) throw new BadRequestException('Cannot change your own role');
    return this.prisma.user
      .update({ where: { id: userId }, data: { role }, omit: { password: true, googleId: true } })
      .catch((e) => {
        if (e.code === 'P2025') throw new NotFoundException('User not found');
        throw e;
      });
  }

  // Seed ADMIN từ ADMIN_EMAIL / ADMIN_PASSWORD (user đã có → chỉ nâng role, giữ mật khẩu)
  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return;
    await this.prisma.user.upsert({
      where: { email },
      update: { role: 'ADMIN' },
      create: { email, password: await bcrypt.hash(password, 10), fullName: 'Admin', role: 'ADMIN' },
    });
    this.logger.log(`Admin seeded: ${email}`);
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
      this.logger.log(`Reset link for ${user.email}: ${this.frontendUrl}/reset-password?token=${token}`);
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

  // Callback → về frontend, token để sau # (không gửi lên server, không lọt log); lỗi / huỷ → login?error=google
  async googleRedirectUrl(code?: string, state?: string) {
    const result = await this.googleLogin(code, state).catch(() => null);
    return result ? `${this.frontendUrl}/auth/callback#token=${result.accessToken}` : `${this.frontendUrl}/login?error=google`;
  }

  private get frontendUrl() {
    return this.config.get('FRONTEND_URL', 'http://localhost:3005');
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

const publicUser = { id: true, fullName: true, role: true } as const;

const hashToken =(token: string) => createHash('sha256').update(token).digest('hex');
