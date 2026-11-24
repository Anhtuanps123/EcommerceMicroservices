'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';
import type { Address, AddressInput } from './types';

// Lỗi 400 từ Auth → tiếng Việt
function message(error: unknown) {
  if (error instanceof ApiError && error.status === 400) {
    if (error.message.includes('Maximum')) return 'Tối đa 10 địa chỉ, hãy xoá bớt địa chỉ cũ.';
    if (error.message.includes('default')) return 'Không thể xoá địa chỉ mặc định.';
    if (error.message.includes('phone')) return 'Số điện thoại không hợp lệ.';
  }
  if (error instanceof ApiError && error.status === 404) return 'Địa chỉ không còn tồn tại.';
  return errorMessage(error);
}

async function call<T>(path: string, method: string, body?: object): Promise<{ error?: string; data?: T }> {
  try {
    const data = await authed('/account/addresses', (token) => api<T>(path, { method, token, body: body && JSON.stringify(body) }));
    refresh();
    return { data };
  } catch (error) {
    unstable_rethrow(error);
    return { error: message(error) };
  }
}

// Thêm (id rỗng) / sửa → trả địa chỉ đã lưu để Checkout chọn luôn
export async function saveAddress(id: string | undefined, input: AddressInput) {
  // Chỉ gửi field Auth nhận (client có thể truyền nguyên object Address)
  const address: AddressInput = {
    fullName: input.fullName.trim(),
    phone: input.phone.replace(/[\s.-]/g, ''),
    province: input.province.trim(),
    district: input.district.trim(),
    ward: input.ward.trim(),
    street: input.street.trim(),
    isDefault: !!input.isDefault,
  };
  if (Object.values(address).some((value) => value === '')) return { error: 'Vui lòng nhập đủ thông tin.' };
  if (!/^(0|\+84)\d{9}$/.test(address.phone)) return { error: 'Số điện thoại không hợp lệ.' };
  return call<Address>(id ? `/auth/addresses/${id}` : '/auth/addresses', id ? 'PUT' : 'POST', address);
}

export const setDefaultAddress = async (id: string) => call<Address>(`/auth/addresses/${id}/default`, 'PATCH');

export const deleteAddress = async (id: string) => call(`/auth/addresses/${id}`, 'DELETE');
