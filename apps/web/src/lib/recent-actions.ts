'use server';

import { refresh } from 'next/cache';
import { api } from './api';
import { readRecentIds, writeRecentIds } from './recent';
import { getToken } from './session';

// Ghi 1 lượt xem (gọi từ trang chi tiết); lỗi bỏ qua, không ảnh hưởng trang
export async function recordView(productId: string) {
  const token = await getToken();
  if (token) return api(`/recent/${productId}`, { method: 'PUT', token }).catch(() => undefined);
  await writeRecentIds([productId, ...(await readRecentIds()).filter((id) => id !== productId)]);
}

export async function clearRecent() {
  const token = await getToken();
  if (token) await api('/recent', { method: 'DELETE', token }).catch(() => undefined);
  else await writeRecentIds([]);
  refresh();
}
