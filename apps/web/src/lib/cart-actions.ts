'use server';

import { redirect } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { getToken } from './session';

// Thêm vào giỏ (cộng dồn); chưa đăng nhập / token hết hạn → login rồi quay lại trang sản phẩm
export async function addToCart(productId: string, quantity: number, buyNow: boolean) {
  const token = await getToken();
  const loginUrl = `/login?next=/products/${productId}`;
  if (!token) redirect(loginUrl);
  try {
    await api('/cart/items', { method: 'POST', token, body: JSON.stringify({ productId, quantity }) });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(loginUrl);
    // 400 "Only N in stock": số lượng trong giỏ + thêm vượt tồn kho
    const inStock = error instanceof ApiError && error.message.match(/Only (\d+) in stock/)?.[1];
    return { error: inStock ? `Chỉ còn ${inStock} sản phẩm (tính cả số đã có trong giỏ).` : errorMessage(error) };
  }
  if (buyNow) redirect('/cart');
  return { error: undefined };
}
