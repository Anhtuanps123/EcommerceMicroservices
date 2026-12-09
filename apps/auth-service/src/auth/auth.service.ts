import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload, Role } from '@ecommerce/shared';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { createTransport } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ChangePasswordDto, ForgotPasswordDto, ResetPasswordDto } from './dto/password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthService.name);
  private readonly mailer;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    const port = Number(config.get('SMTP_PORT') ?? 465);
    this.mailer = config.get('SMTP_HOST')
      ? createTransport({
          host: config.get('SMTP_HOST'),
          port,
          secure: port === 465,
          auth: { user: config.get('SMTP_USER'), pass: config.get('SMTP_PASS') },
        })
      : null;
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already exists');

    const user = await this.prisma.user
      .create({ data: { email: dto.email, fullName: dto.fullName, password: await bcrypt.hash(dto.password, 10) } })
      .catch((error) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictException('Email already exists');
        }
        throw error;
      });
    const { password: _, sessionVersion: _sessionVersion, ...result } = user;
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
    const user = await this.prisma.user.findUnique({ where: { id: userId }, omit: { googleId: true } });
    if (!user) throw new UnauthorizedException();
    const { password, sessionVersion: _sessionVersion, ...result } = user;
    return { ...result, hasPassword: !!password };
  }

  // Thông tin public (tên shop / người mua), không trả email
  async findUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { ...publicUser, _count: { select: { followers: true } } } });
    if (!user) throw new NotFoundException('User not found');
    const { _count, ...rest } = user;
    return { ...rest, followers: _count.followers };
  }

  findUsers(ids: string[]) {
    return this.prisma.user.findMany({ where: { id: { in: ids } }, select: publicUser });
  }

  // Role: BUYER tự lên SELLER (trả token mới mang role mới), ADMIN đổi role người khác
  async becomeSeller(userId: string) {
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, role: 'BUYER' },
      data: { role: 'SELLER', sessionVersion: { increment: 1 } },
    });
    if (!count) throw new BadRequestException('Only BUYER can become SELLER');
    return this.signToken(await this.prisma.user.findUniqueOrThrow({ where: { id: userId } }));
  }

  async updateRole(userId: string, role: Role, adminId: string) {
    if (userId === adminId) throw new BadRequestException('Cannot change your own role');
    return this.prisma.user
      .update({
        where: { id: userId },
        data: { role, sessionVersion: { increment: 1 } },
        omit: { password: true, googleId: true, sessionVersion: true },
      })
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
      // Không await: thời gian phản hồi như nhau dù email có tồn tại hay không
      void this.sendResetMail(user.email, `${this.frontendUrl}/reset-password?token=${token}`);
    }
    return { message: 'If the email exists, a reset link has been sent' };
  }

  // Có SMTP_HOST → gửi email, chưa cấu hình (dev) → log link ra console
  private async sendResetMail(email: string, link: string) {
    if (!this.mailer) return this.logger.log(`Reset link for ${email}: ${link}`);
    await this.mailer
      .sendMail({
        from: this.config.get('MAIL_FROM') ?? this.config.get('SMTP_USER'),
        to: email,
        subject: 'Đặt lại mật khẩu MarketHub',
        text: `Bấm vào link sau để đặt lại mật khẩu (hết hạn sau 15 phút):\n${link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`,
        html: `<p>Bấm vào link sau để đặt lại mật khẩu (hết hạn sau 15 phút):</p><p><a href="${link}">Đặt lại mật khẩu</a></p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`,
      })
      .then(() => this.logger.log(`Reset mail sent to ${email}`))
      .catch((e) => this.logger.error(`Send reset mail failed: ${e.message}`));
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = hashToken(dto.token);
    const password = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      const resetToken = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
      if (!resetToken) throw new BadRequestException('Invalid or expired token');
      const { count } = await tx.passwordResetToken.deleteMany({
        where: { id: resetToken.id, expiresAt: { gt: new Date() } },
      });
      if (!count) throw new BadRequestException('Invalid or expired token');
      await tx.user.update({ where: { id: resetToken.userId }, data: { password, sessionVersion: { increment: 1 } } });
      await tx.passwordResetToken.deleteMany({ where: { userId: resetToken.userId } });
    });
    return { message: 'Password has been reset' };
  }

  // Đổi mật khẩu khi đã đăng nhập: có mật khẩu → phải đúng mật khẩu cũ; chỉ có Google → đặt mới
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (user.password && !(dto.currentPassword && (await bcrypt.compare(dto.currentPassword, user.password)))) {
      throw new BadRequestException('Current password is incorrect');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: await bcrypt.hash(dto.newPassword, 10), sessionVersion: { increment: 1 } },
    });
    return { message: 'Password has been changed' };
  }

  // Google OAuth 2.0
  async googleAuthUrl() {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      this.logger.warn('Google OAuth chưa cấu hình (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)');
      return { url: `${this.frontendUrl}/login?error=google`, nonce: null };
    }
    const nonce = randomBytes(32).toString('base64url');
    const state = await this.jwt.signAsync({ nonce }, { secret: clientSecret, expiresIn: '10m' });
    return { url: `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: clientId,
      redirect_uri: this.config.getOrThrow('GOOGLE_CALLBACK_URL'),
      response_type: 'code',
      scope: 'openid email profile',
      state,
    })}`, nonce };
  }

  // Callback → về frontend, token để sau # (không gửi lên server, không lọt log); lỗi / huỷ → login?error=google
  async googleRedirectUrl(code?: string, state?: string, nonce?: string) {
    const result = await this.googleLogin(code, state, nonce).catch(() => null);
    return result ? `${this.frontendUrl}/auth/callback#token=${result.accessToken}` : `${this.frontendUrl}/login?error=google`;
  }

  private get frontendUrl() {
    return this.config.get('FRONTEND_URL', 'http://localhost:3005');
  }

  async googleLogin(code?: string, state?: string, nonce?: string) {
    const clientSecret = this.config.getOrThrow<string>('GOOGLE_CLIENT_SECRET');
    const validState = state && (await this.jwt.verifyAsync<{ nonce: string }>(state, { secret: clientSecret }).catch(() => null));
    if (!code || !nonce || !validState || validState.nonce !== nonce) throw new UnauthorizedException('Invalid Google callback');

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

    // Lần đầu gắn Google vào tài khoản đăng ký bằng mật khẩu (email chưa từng xác minh) → xoá mật khẩu + thu hồi phiên cũ,
    // tránh kẻ xấu đăng ký trước bằng email nạn nhân rồi vẫn đăng nhập được; chủ thật đặt lại mật khẩu ở /account/password
    const existing = await this.prisma.user.findUnique({ where: { email: profile.email }, select: { id: true, googleId: true, password: true } });
    if (existing && !existing.googleId && existing.password) {
      await this.prisma.user.update({ where: { id: existing.id }, data: { password: null, sessionVersion: { increment: 1 } } });
    }

    // Link existing account by email or create new one
    const user = await this.prisma.user.upsert({
      where: { email: profile.email },
      update: { googleId: profile.sub },
      create: { email: profile.email, googleId: profile.sub, fullName: profile.name },
    });
    return this.signToken(user);
  }

  async session(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId }, select: { sessionVersion: true, role: true } });
  }

  private async signToken(user: { id: string; email: string; role: Role; sessionVersion: number }) {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role, sessionVersion: user.sessionVersion };
    return { accessToken: await this.jwt.signAsync(payload) };
  }
}

const publicUser = { id: true, fullName: true, role: true } as const;

const hashToken =(token: string) => createHash('sha256').update(token).digest('hex');
