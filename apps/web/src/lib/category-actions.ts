'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';

const messages: Record<number, string> = {
  403: 'Chỉ quản trị viên được quản lý danh mục.',
  404: 'Danh mục không còn tồn tại.',
  409: 'Tên danh mục đã tồn tại.',
};

// Gọi API danh mục (ADMIN) → { error } tiếng Việt, thành công thì refresh danh sách
async function call(path: string, method: string, body?: object) {
  try {
    await authed('/admin/categories', (token) => api(path, { method, token, body: body && JSON.stringify(body) }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: (error instanceof ApiError && messages[error.status]) || errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}

// Thêm (id rỗng) / sửa tên danh mục
export async function saveCategory(id: string | undefined, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: 'Nhập tên danh mục.' };
  if (trimmed.length > 100) return { error: 'Tối đa 100 ký tự.' };
  return call(id ? `/categories/${id}` : '/categories', id ? 'PATCH' : 'POST', { name: trimmed });
}

// DELETE → 204, sản phẩm thuộc danh mục chuyển "Chưa phân loại"
export const deleteCategory = async (id: string) => call(`/categories/${id}`, 'DELETE');
