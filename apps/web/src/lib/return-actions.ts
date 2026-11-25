'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import type { ReturnStatus } from '@ecommerce/shared';
import { api, errorMessage } from './api';
import { authed } from './session';
import { uploadImages, validateImages } from './media';
import type { ReturnRequest } from './types';

// Buyer gửi yêu cầu trả hàng: upload ảnh (≤ 5) → POST /returns → trang chi tiết yêu cầu
export async function createReturn(next: string, formData: FormData) {
  const files = formData.getAll('files').filter((value): value is File => value instanceof File && value.size > 0);
  const validationError = validateImages(files, 5);
  if (validationError) return { error: validationError };
  let id: string;
  try {
    id = await authed(next, async (token) => {
      const images = await uploadImages(token, files);
      const body = {
        orderId: formData.get('orderId'),
        items: JSON.parse(String(formData.get('items'))),
        reason: formData.get('reason'),
        description: formData.get('description') || undefined,
        images,
        bankName: formData.get('bankName'),
        bankAccount: formData.get('bankAccount'),
        accountHolder: formData.get('accountHolder'),
      };
      return (await api<ReturnRequest>('/returns', { method: 'POST', token, body: JSON.stringify(body) })).id;
    });
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  redirect(`/returns/${id}`);
}

export async function changeReturnStatus(id: string, status: ReturnStatus, next: string, extra?: { rejectReason?: string; carrier?: string; trackingCode?: string }) {
  try {
    await authed(next, (token) => api(`/returns/${id}/status`, { method: 'PATCH', token, body: JSON.stringify({ status, ...extra }) }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
