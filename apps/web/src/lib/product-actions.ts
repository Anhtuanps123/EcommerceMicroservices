'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import type { FormState } from './auth-actions';
import { authed } from './session';

// Thêm (id rỗng) / sửa sản phẩm; kiểm tra trước theo CreateProductDto để báo lỗi từng field tiếng Việt
export async function saveProduct(id: string | undefined, _: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    ['name', 'description', 'price', 'stock', 'categoryId', 'imageUrl'].map((key) => [key, String(formData.get(key) ?? '').trim()]),
  );
  const price = Number(values.price);
  const stock = Number(values.stock || 0);
  const fieldErrors: Record<string, string> = {};
  if (!values.name) fieldErrors.name = 'Nhập tên sản phẩm.';
  else if (values.name.length > 200) fieldErrors.name = 'Tối đa 200 ký tự.';
  if (!/^\d+(\.\d{1,2})?$/.test(values.price) || !(price > 0)) fieldErrors.price = 'Giá phải lớn hơn 0, tối đa 2 chữ số thập phân.';
  if (!Number.isInteger(stock) || stock < 0) fieldErrors.stock = 'Tồn kho là số nguyên ≥ 0.';
  if (values.imageUrl && !URL.canParse(values.imageUrl)) fieldErrors.imageUrl = 'Link ảnh không hợp lệ (http://...).';
  if (Object.keys(fieldErrors).length) return { values, fieldErrors };

  const next = id ? `/seller/products/${id}/edit` : '/seller/products/new';
  try {
    await authed(next, (token) =>
      api(id ? `/products/${id}` : '/products', {
        method: id ? 'PATCH' : 'POST',
        token,
        // Rỗng → null: bỏ mô tả / ảnh / danh mục khi sửa
        body: JSON.stringify({
          name: values.name,
          description: values.description || null,
          price,
          stock,
          imageUrl: values.imageUrl || null,
          categoryId: values.categoryId || null,
        }),
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    const messages: Record<number, string> = {
      403: 'Bạn không có quyền sửa sản phẩm này.',
      404: 'Sản phẩm không còn tồn tại.',
    };
    if (error instanceof ApiError && error.status === 400 && /category/i.test(error.message))
      return { values, fieldErrors: { categoryId: 'Danh mục không còn tồn tại.' } };
    return { values, error: (error instanceof ApiError && messages[error.status]) || errorMessage(error) };
  }
  redirect('/seller/products');
}

// DELETE /products/:id → 204 (đơn cũ vẫn giữ snapshot)
export async function deleteProduct(id: string) {
  try {
    await authed('/seller/products', (token) => api(`/products/${id}`, { method: 'DELETE', token }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
