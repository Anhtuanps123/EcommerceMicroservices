// Phiên đăng nhập: JWT lưu ở cookie httpOnly (chỉ server đọc được), đặt/xoá trong Server Action
import { cache } from 'react';
import { cookies } from 'next/headers';
import { api } from './api';
import type { User } from './types';

export const TOKEN_COOKIE = 'token';

export async function getToken() {
  return (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
}

// null = chưa đăng nhập / token hết hạn; cache trong 1 request (Header + trang cùng gọi chỉ fetch 1 lần)
export const getCurrentUser = cache(async () => {
  const token = await getToken();
  return token ? api<User>('/auth/me', { token }).catch(() => null) : null;
});
