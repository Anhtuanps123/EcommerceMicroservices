'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { api, errorMessage } from './api';
import { authed, getToken } from './session';
import type { FollowStatus } from './types';

// id sản phẩm đã thích (tô ♥); chưa đăng nhập / lỗi → []
export async function likedIds() {
  const token = await getToken();
  return token ? api<string[]>('/wishlist/ids', { token, cache: 'no-store' }).catch(() => []) : [];
}

// Thích / bỏ thích; chưa đăng nhập → login rồi quay lại `next`
export async function setLiked(productId: string, liked: boolean, next: string) {
  try {
    await authed(next, (token) => api(`/wishlist/${productId}`, { method: liked ? 'PUT' : 'DELETE', token }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}

// Theo dõi / bỏ theo dõi shop → trạng thái mới
export async function setFollowing(sellerId: string, following: boolean, next: string) {
  try {
    const status = await authed(next, (token) => api<FollowStatus>(`/auth/follows/${sellerId}`, { method: following ? 'PUT' : 'DELETE', token }));
    refresh();
    return { status };
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}
