'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';

// Gọi API giỏ; lỗi → { error } tiếng Việt (redirect login vẫn throw qua unstable_rethrow)
async function cartCall(next: string, path: string, init: RequestInit = {}) {
  try {
    await authed(next, (token) => api(path, { ...init, token }));
  } catch (error) {
    unstable_rethrow(error);
    // 400 "Only N in stock": vượt tồn kho
    const inStock = error instanceof ApiError && error.message.match(/Only (\d+) in stock/)?.[1];
    return { error: inStock ? `Chỉ còn ${inStock} sản phẩm` : errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}

// Thêm vào giỏ (cộng dồn); Mua ngay → mở giỏ
export async function addToCart(productId: string, quantity: number, buyNow: boolean, variantId?: string) {
  const result = await cartCall(`/products/${productId}`, '/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, variantId, quantity }),
  });
  if (result.error) return { error: result.error.startsWith('Chỉ còn') ? `${result.error} (tính cả số đã có trong giỏ).` : result.error };
  if (buyNow) redirect('/cart');
  return result;
}

const itemPath = (productId: string, variantId?: string | null) =>
  `/cart/items/${productId}${variantId ? `?variantId=${variantId}` : ''}`;

export async function updateCartItem(productId: string, quantity: number, variantId?: string | null) {
  return cartCall('/cart', itemPath(productId, variantId), { method: 'PATCH', body: JSON.stringify({ quantity }) });
}

export async function removeCartItem(productId: string, variantId?: string | null) {
  return cartCall('/cart', itemPath(productId, variantId), { method: 'DELETE' });
}

// Tick / bỏ tick (items trống → cả giỏ)
export async function selectCartItems(selected: boolean, items?: { productId: string; variantId?: string }[]) {
  return cartCall('/cart', '/cart/selection', { method: 'PATCH', body: JSON.stringify({ selected, items }) });
}

export async function clearCart() {
  await cartCall('/cart', '/cart', { method: 'DELETE' });
}
