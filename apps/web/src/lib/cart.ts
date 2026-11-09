import { api } from './api';
import { authed } from './session';
import type { Cart, CartItem, Product } from './types';

export type AvailableItem = CartItem & { product: Product };

// Cột bảng giỏ (Figma: Sản phẩm fill · Đơn giá 150 · Số lượng 150 · Thành tiền 160 · Thao tác 80)
// Bảng chỉ ở desktop (≥ lg): thumb · sản phẩm · đơn giá · số lượng · thành tiền · thao tác; < lg dạng card
export const CART_GRID = 'lg:grid lg:grid-cols-[80px_1fr_150px_150px_160px_80px] lg:items-center lg:gap-4';

export const getCart = (next: string) => authed(next, (token) => api<Cart>('/cart', { token }));

// Item còn bán nhóm theo seller (mỗi nhóm = 1 đơn khi đặt); item product null (sp đã xoá) tách riêng, không tính tiền
export function splitCart(items: CartItem[]) {
  const groups = new Map<string, AvailableItem[]>();
  const unavailable = items.filter((item) => !item.product);
  for (const item of items) if (item.product) groups.set(item.product.sellerId, [...(groups.get(item.product.sellerId) ?? []), item as AvailableItem]);
  const sum = (list: AvailableItem[]) => list.reduce((total, item) => total + Number(item.product.price) * item.quantity, 0);
  return { groups: [...groups].map(([sellerId, list]) => ({ sellerId, items: list, total: sum(list) })), unavailable, total: sum([...groups.values()].flat()) };
}
