'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { getProduct } from './catalog';
import { GUEST_CART_LIMIT, type GuestItem, readGuestCart, writeGuestCart } from './guest-cart';
import { authed, getToken } from './session';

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

// Giỏ khách (chưa đăng nhập, 10.12): đọc → sửa → ghi cookie; stock / phân loại kiểm như backend
const sameItem = (productId: string, variantId?: string | null) => (item: GuestItem) => item.p === productId && (item.v ?? null) === (variantId || null);

async function guestCall(change: (items: GuestItem[]) => Promise<GuestItem[] | string>) {
  const result = await change(await readGuestCart());
  if (typeof result === 'string') return { error: result };
  await writeGuestCart(result);
  refresh();
  return { error: undefined };
}

async function guestStockError(productId: string, variantId: string | undefined, quantity: number) {
  const product = await getProduct(productId);
  if (!product) return 'Sản phẩm không còn bán.';
  const variants = product.variants ?? [];
  if (!!variants.length !== !!variantId) return 'Vui lòng chọn phân loại hàng.';
  const stock = variantId ? variants.find((v) => v.id === variantId)?.stock : product.stock;
  if (stock === undefined) return 'Phân loại không còn bán.';
  if (quantity > stock) return `Chỉ còn ${stock} sản phẩm`;
}

// Thêm vào giỏ (cộng dồn); Mua ngay → mở giỏ
export async function addToCart(productId: string, quantity: number, buyNow: boolean, variantId?: string) {
  const result = !(await getToken()) ? await guestCall(async (items) => {
    const existing = items.find(sameItem(productId, variantId));
    if (!existing && items.length >= GUEST_CART_LIMIT) return `Giỏ hàng khách tối đa ${GUEST_CART_LIMIT} sản phẩm — hãy đăng nhập để thêm.`;
    const error = await guestStockError(productId, variantId, quantity + (existing?.q ?? 0));
    if (error) return error;
    return existing
      ? items.map((item) => (item === existing ? { ...item, q: item.q + quantity, s: true } : item))
      : [...items, { p: productId, ...(variantId && { v: variantId }), q: quantity, s: true }];
  }) : await cartCall(`/products/${productId}`, '/cart/items', {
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
  if (!(await getToken()))
    return guestCall(async (items) => {
      if (!items.some(sameItem(productId, variantId))) return 'Sản phẩm không có trong giỏ.';
      return (await guestStockError(productId, variantId ?? undefined, quantity)) ?? items.map((item) => (sameItem(productId, variantId)(item) ? { ...item, q: quantity } : item));
    });
  return cartCall('/cart', itemPath(productId, variantId), { method: 'PATCH', body: JSON.stringify({ quantity }) });
}

export async function removeCartItem(productId: string, variantId?: string | null) {
  if (!(await getToken())) return guestCall(async (items) => items.filter((item) => !sameItem(productId, variantId)(item)));
  return cartCall('/cart', itemPath(productId, variantId), { method: 'DELETE' });
}

// Tick / bỏ tick (items trống → cả giỏ)
export async function selectCartItems(selected: boolean, items?: { productId: string; variantId?: string }[]) {
  if (!(await getToken()))
    return guestCall(async (guest) => guest.map((item) => (!items || items.some((key) => sameItem(key.productId, key.variantId)(item)) ? { ...item, s: selected } : item)));
  return cartCall('/cart', '/cart/selection', { method: 'PATCH', body: JSON.stringify({ selected, items }) });
}

export async function clearCart() {
  if (!(await getToken())) return void (await guestCall(async () => []));
  await cartCall('/cart', '/cart', { method: 'DELETE' });
}
