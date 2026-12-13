import { FREE_SHIPPING_MIN, shippingFee } from '@ecommerce/shared';
import { api } from './api';
import { guestCartView } from './guest-cart';
import { authed, getToken } from './session';
import type { Cart, CartItem, Product } from './types';

export type AvailableItem = CartItem & { product: Product };

// Cột bảng giỏ (Figma: Sản phẩm fill · Đơn giá 150 · Số lượng 150 · Thành tiền 160 · Thao tác 80)
// Bảng chỉ ở desktop (≥ lg): thumb · sản phẩm · đơn giá · số lượng · thành tiền · thao tác; < lg dạng card
export const CART_GRID = 'lg:grid lg:grid-cols-[110px_1fr_150px_150px_160px_80px] lg:items-center lg:gap-4';

// Chưa đăng nhập → giỏ khách (cookie, 10.12)
export const getCart = async (next: string) => ((await getToken()) ? authed(next, (token) => api<Cart>('/cart', { token })) : guestCartView());

// Giá / tồn kho / khoá theo biến thể (nếu có)
export const itemPrice = (item: AvailableItem) => item.variant?.price ?? item.product.price;
export const itemStock = (item: AvailableItem) => item.variant?.stock ?? item.product.stock;
export const itemKey = (item: CartItem) => `${item.productId}:${item.variantId ?? ''}`;

// Item còn bán nhóm theo seller (mỗi nhóm = 1 đơn khi đặt); sp đã xoá / biến thể không còn → tách riêng, không tính tiền
export function splitCart(items: CartItem[]) {
  const groups = new Map<string, AvailableItem[]>();
  const isAvailable = (item: CartItem) => item.product && (!item.variantId || item.variant);
  const unavailable = items.filter((item) => !isAvailable(item));
  for (const item of items) if (isAvailable(item)) groups.set(item.product!.sellerId, [...(groups.get(item.product!.sellerId) ?? []), item as AvailableItem]);
  // Tiền chỉ tính item đã tick; phí ship theo từng đơn (seller) có item đã tick, giống backend
  const sum = (list: AvailableItem[]) => list.reduce((total, item) => total + (item.selected ? Number(itemPrice(item)) * item.quantity : 0), 0);
  const list = [...groups].map(([sellerId, items]) => {
    const subtotal = sum(items);
    const fee = items.some((item) => item.selected) ? shippingFee(subtotal) : 0;
    return { sellerId, items, subtotal, shippingFee: fee, total: subtotal + fee, freeShippingGap: fee ? FREE_SHIPPING_MIN - subtotal : 0 };
  });
  const subtotal = list.reduce((n, g) => n + g.subtotal, 0);
  const fees = list.reduce((n, g) => n + g.shippingFee, 0);
  return { groups: list, unavailable, subtotal, shippingFee: fees, total: subtotal + fees, freeShippingCount: list.filter((g) => g.subtotal && !g.shippingFee).length };
}
