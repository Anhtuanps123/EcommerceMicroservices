// Đọc dữ liệu public (sản phẩm, danh mục, tên seller) qua Gateway
import { api, ApiError, query } from './api';
import type { Category, Paged, Product, PublicUser } from './types';

export interface ProductQuery {
  ids?: string;
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  sellerId?: string;
  sort?: ProductSort;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  onSale?: boolean;
}

// Sort + lọc nâng cao (10.11); relevance chỉ có nghĩa khi có từ khoá
export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Liên quan' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'best_selling', label: 'Bán chạy' },
  { value: 'rating', label: 'Đánh giá cao' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
  { value: 'discount', label: 'Giảm nhiều' },
] as const;
export type ProductSort = (typeof SORT_OPTIONS)[number]['value'];

export const sortParam = (value: string | string[] | undefined, fallback: ProductSort): ProductSort =>
  SORT_OPTIONS.find((option) => option.value === value)?.value ?? fallback;

// Lọc giá / sao từ URL: sai định dạng → bỏ qua, min > max → đổi chỗ (API trả 400)
export function filterParams(params: Record<string, string | string[] | undefined>) {
  const num = (value: string | string[] | undefined) => {
    const n = typeof value === 'string' && value.trim() ? Number(value) : NaN;
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  let [minPrice, maxPrice] = [num(params.minPrice), num(params.maxPrice)];
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  const rating = num(params.minRating);
  const minRating = rating && Number.isInteger(rating) && rating <= 5 ? rating : undefined;
  return { minPrice, maxPrice, minRating };
}

export const getProducts = (params: ProductQuery) => api<Paged<Product>>(`/products${query({ ...params })}`);

// Gợi ý (10.10): cùng danh mục với sp gốc (bán chạy → đánh giá), thiếu bù bán chạy toàn sàn; ids rỗng = bán chạy
export const getRecommendations = (ids: string[], limit: number) =>
  api<Product[]>(`/products/recommendations${query({ ids: ids.join(',') || undefined, limit })}`);

// Mua kèm (10.10): sp người mua các sp gốc cũng mua (Order Service), thiếu → bù gợi ý cùng danh mục
export async function getBoughtTogether(ids: string[], limit: number) {
  const together = await api<string[]>(`/recommendations/bought-together${query({ productIds: ids.join(','), limit })}`);
  const { items } = together.length ? await getProducts({ ids: together.join(','), limit: together.length }) : { items: [] as Product[] };
  const byId = new Map(items.filter((p) => p.stock > 0).map((p) => [p.id, p]));
  const products = together.flatMap((id) => byId.get(id) ?? []);
  if (products.length >= limit) return products;
  const fill = await getRecommendations(ids.slice(0, 20), limit);
  return [...products, ...fill.filter((p) => !byId.has(p.id))].slice(0, limit);
}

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
