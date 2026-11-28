// Đọc dữ liệu public (sản phẩm, danh mục, tên seller) qua Gateway
import { api, ApiError, query } from './api';
import type { Category, Paged, Product, PublicUser } from './types';

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  sellerId?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

export const getProducts = (params: ProductQuery) => api<Paged<Product>>(`/products${query({ ...params })}`);

export const getCategories = () => api<Category[]>('/categories');

// 404 / id sai định dạng (400) → null, lỗi khác (Gateway chết...) vẫn throw
const orNull = (error: unknown) => {
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
  throw error;
};

export const getProduct = (id: string) => api<Product>(`/products/${id}`).catch(orNull);

export const getSeller = (id: string) => api<PublicUser>(`/auth/users/${id}`).catch(orNull);

// Tên nhiều user 1 lần (seller của giỏ / danh sách đơn) → Map id → user; lỗi → Map rỗng (UI fallback #id)
export async function getUsers(ids: string[]) {
  const unique = [...new Set(ids)];
  const users = unique.length ? await api<PublicUser[]>(`/auth/users${query({ ids: unique.join(',') })}`).catch(() => []) : [];
  return new Map(users.map((user) => [user.id, user]));
}

// ?page=abc / âm → 1
export const pageParam = (value: string | string[] | undefined) => Math.max(1, Number(value) || 1);

export const textParam = (value: string | string[] | undefined) => (typeof value === 'string' ? value.trim() : '');

// categoryId không phải UUID → bỏ qua (API trả 400 cho id sai định dạng)
export const idParam = (value: string | string[] | undefined) => {
  const id = textParam(value);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : '';
};
