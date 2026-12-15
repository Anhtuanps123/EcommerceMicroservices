// Sản phẩm xem gần đây (10.10): đăng nhập → Product Service /recent, khách → cookie httpOnly `recent` (≤ 20 id, mới nhất trước)
import { cookies } from 'next/headers';
import { cache } from 'react';
import { api, query } from './api';
import { getToken } from './session';
import type { Paged, Product } from './types';

export const RECENT_COOKIE = 'recent';
export const RECENT_LIMIT = 20;
const UUID = /^[0-9a-f-]{36}$/i;

export async function readRecentIds() {
  const value = (await cookies()).get(RECENT_COOKIE)?.value ?? '';
  return value.split('~').filter((id) => UUID.test(id)).slice(0, RECENT_LIMIT);
}

// Chỉ gọi trong Server Action; rỗng → xoá cookie
export async function writeRecentIds(ids: string[]) {
  const store = await cookies();
  if (!ids.length) return store.delete(RECENT_COOKIE);
  store.set(RECENT_COOKIE, ids.slice(0, RECENT_LIMIT).join('~'), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}

// Khách: lấy sp theo id rồi xếp lại theo thứ tự cookie (sp đã xoá tự bỏ)
export const getRecent = cache(async (limit: number = RECENT_LIMIT): Promise<Product[]> => {
  const token = await getToken();
  if (token) return api<Product[]>(`/recent${query({ limit })}`, { token, cache: 'no-store' });
  const ids = (await readRecentIds()).slice(0, limit);
  if (!ids.length) return [];
  const { items } = await api<Paged<Product>>(`/products${query({ ids: ids.join(','), limit: ids.length })}`);
  const byId = new Map(items.map((product) => [product.id, product]));
  return ids.flatMap((id) => byId.get(id) ?? []);
});

// Sau đăng nhập: gộp lịch sử khách lên tài khoản, thành công → xoá cookie; lỗi → giữ, không chặn đăng nhập
export async function mergeRecent(token: string) {
  const productIds = await readRecentIds();
  if (!productIds.length) return;
  try {
    await api('/recent/merge', { method: 'POST', token, body: JSON.stringify({ productIds }) });
    (await cookies()).delete(RECENT_COOKIE);
  } catch (error) {
    console.error('Merge recent views failed', error);
  }
}
