'use server';

import { cookies } from 'next/headers';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { mergeRecent } from './recent';
import { mergeGuestCart } from './guest-cart';
import { authed, TOKEN_COOKIE } from './session';
import type { User } from './types';

export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  done?: boolean;
  expired?: boolean;
}

const field = (formData: FormData, name: string) => String(formData.get(name) ?? '');

// JWT hết hạn sau 1 ngày (JWT_EXPIRES_IN) → cookie cùng thời hạn; đăng nhập → gộp giỏ khách (10.12)
async function saveToken(token: string) {
  await Promise.all([mergeGuestCart(token), mergeRecent(token)]);
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
}

const loginRequest = (email: string, password: string) =>
  api<{ accessToken: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

// Chỉ cho redirect trong site (chặn ?next=https://... / //evil.com)
const safeNext = (next: string) => (next.startsWith('/') && !next.startsWith('//') ? next : '/');

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, 'email').trim();
  try {
    await saveToken((await loginRequest(email, field(formData, 'password'))).accessToken);
  } catch (error) {
    const unauthorized = error instanceof ApiError && error.status === 401;
    return { values: { email }, error: unauthorized ? 'Email hoặc mật khẩu không đúng.' : errorMessage(error) };
  }
  redirect(safeNext(field(formData, 'next')));
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: field(formData, 'fullName').trim(), email: field(formData, 'email').trim() };
  const password = field(formData, 'password');
  try {
    await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...values, fullName: values.fullName || undefined, password }),
    });
    await saveToken((await loginRequest(values.email, password)).accessToken);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return { values, fieldErrors: { email: 'Email đã được sử dụng.' } };
    return { values, error: errorMessage(error) };
  }
  redirect('/');
}

export async function forgotPassword(_: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, 'email').trim();
  try {
    await api('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    return { values: { email }, done: true };
  } catch (error) {
    return { values: { email }, error: errorMessage(error) };
  }
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const newPassword = field(formData, 'password');
  // Kiểm tra trước: backend trả 400 cho cả lỗi validation lẫn token hết hạn
  if (newPassword.length < 6) return { fieldErrors: { password: 'Tối thiểu 6 ký tự.' } };
  if (newPassword !==field(formData, 'confirm')) return { fieldErrors: { confirm: 'Mật khẩu nhập lại không khớp.' } };
  try {
    await api('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: field(formData, 'token'), newPassword }) });
    return { done: true };
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { expired: true };
    return { error: errorMessage(error) };
  }
}

// Đổi mật khẩu khi đã đăng nhập (tài khoản chỉ có Google: không có ô mật khẩu hiện tại → đặt mới)
export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const newPassword = field(formData, 'password');
  if (newPassword.length < 6) return { fieldErrors: { password: 'Tối thiểu 6 ký tự.' } };
  if (newPassword !== field(formData, 'confirm')) return { fieldErrors: { confirm: 'Mật khẩu nhập lại không khớp.' } };
  try {
    await authed('/account/password', (token) =>
      api('/auth/password', {
        method: 'PATCH',
        token,
        body: JSON.stringify({ currentPassword: formData.get('currentPassword') ?? undefined, newPassword }),
      }),
    );
    return { done: true };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 400) return { fieldErrors: { currentPassword: 'Mật khẩu hiện tại không đúng.' } };
    return { error: errorMessage(error) };
  }
}

// Google callback: token từ #fragment → kiểm tra bằng /auth/me rồi mới lưu cookie
export async function googleSession(token: string) {
  const user = token ? await api<User>('/auth/me', { token }).catch(() => null) : null;
  if (!user) redirect('/login?error=google');
  await saveToken(token);
  redirect('/');
}

// BUYER → SELLER: backend trả token mới mang role SELLER → thay cookie
export async function becomeSeller() {
  const { accessToken } = await authed('/account', (token) => api<{ accessToken: string }>('/auth/become-seller', { method: 'POST', token }));
  await saveToken(accessToken);
  redirect('/seller/products');
}

export async function logout() {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect('/');
}
