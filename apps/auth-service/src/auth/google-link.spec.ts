import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

// Google login lần đầu vào tài khoản đã đăng ký bằng mật khẩu → xoá mật khẩu + thu hồi phiên (chống chiếm tài khoản trước)
const setup = (existing: { id: string; googleId: string | null; password: string | null } | null) => {
  const user = { id: 'u1', email: 'victim@gmail.com', role: 'BUYER', sessionVersion: 1 };
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue(existing),
      update: vi.fn().mockResolvedValue(user),
      upsert: vi.fn().mockResolvedValue(user),
    },
  };
  const jwt = { verifyAsync: vi.fn().mockResolvedValue({ nonce: 'n' }), signAsync: vi.fn().mockResolvedValue('token') };
  const config = { get: vi.fn(), getOrThrow: vi.fn().mockReturnValue('x') };
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'a' }) })
    .mockResolvedValueOnce({ json: async () => ({ email: 'victim@gmail.com', email_verified: true, sub: 'g1', name: 'Victim' }) }));
  return { service: new AuthService(prisma as never, jwt as never, config as never), prisma };
};

afterEach(() => vi.unstubAllGlobals());

describe('AuthService.googleLogin link tài khoản', () => {
  it('tài khoản có mật khẩu, chưa gắn Google → xoá mật khẩu + tăng sessionVersion', async () => {
    const { service, prisma } = setup({ id: 'u1', googleId: null, password: 'hash' });
    await service.googleLogin('code', 'state', 'n');
    expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { password: null, sessionVersion: { increment: 1 } } });
  });

  it('đã gắn Google từ trước → giữ nguyên mật khẩu', async () => {
    const { service, prisma } = setup({ id: 'u1', googleId: 'g1', password: 'hash' });
    await service.googleLogin('code', 'state', 'n');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('tài khoản mới → chỉ tạo user, không update', async () => {
    const { service, prisma } = setup(null);
    await service.googleLogin('code', 'state', 'n');
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.user.upsert).toHaveBeenCalled();
  });
});
