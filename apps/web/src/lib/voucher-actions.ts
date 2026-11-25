'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';

export interface VoucherInput {
  code: string;
  type: 'AMOUNT' | 'PERCENT' | 'FREESHIP';
  value: number;
  maxDiscount: number | null;
  minOrder: number;
  startsAt: string;
  endsAt: string;
  usageLimit: number;
}

// Tạo (id rỗng) / sửa voucher; lỗi backend tiếng Việt trả nguyên (trừ lỗi validate mặc định)
export async function saveVoucher(value: VoucherInput, id?: string) {
  try {
    await authed('/seller/vouchers', (token) =>
      api(id ? `/vouchers/${id}` : '/vouchers', { method: id ? 'PATCH' : 'POST', token, body: JSON.stringify(value) }),
    );
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 400 && /code must match/i.test(error.message))
      return { error: 'Mã chỉ gồm chữ in hoa, số, "-" hoặc "_", 4–20 ký tự.' };
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}

export async function deleteVoucher(id: string) {
  try {
    await authed('/seller/vouchers', (token) => api(`/vouchers/${id}`, { method: 'DELETE', token }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
