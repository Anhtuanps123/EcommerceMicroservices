// Phiên đăng nhập: JWT lưu ở cookie httpOnly (chỉ server đọc được), đặt/xoá trong Server Action
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from './api';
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

// Trang / Server Action cần đăng nhập: chưa có token hoặc API trả 401 (hết hạn) → login rồi quay lại `next`
export async function authed<T>(next: string, call: (token: string) => Promise<T>) {
  const token = await getToken();
  const loginUrl = `/login?next=${encodeURIComponent(next)}`;
  if (!token) redirect(loginUrl);
  try {
    return await call(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(loginUrl);
    throw error;
  }
}

// Kênh người bán: chỉ SELLER / ADMIN, BUYER → trang Tài khoản (nút Trở thành người bán)
export async function requireSeller(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.role === 'BUYER') redirect('/account');
  return user;
}

// Trang quản trị: chỉ ADMIN, role khác → trang chủ
export async function requireAdmin(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.role !== 'ADMIN') redirect('/');
  return user;
}
