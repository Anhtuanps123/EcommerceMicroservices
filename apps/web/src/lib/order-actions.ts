'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';
import type { Order, OrderStatus } from './types';

// Lỗi đặt hàng theo status (Figma: Checkout — Lỗi)
const PLACE_ERRORS: Record<number, { title: string; message: string }> = {
  409: {
    title: 'Không đủ hàng / đặt trùng',
    message: 'Một số sản phẩm không đủ số lượng hoặc đơn đã được đặt. Vui lòng kiểm tra lại giỏ hàng.',
  },
  404: { title: 'Sản phẩm không còn bán', message: 'Giỏ hàng có sản phẩm đã bị người bán xoá. Hãy xoá sản phẩm đó rồi đặt lại.' },
  400: { title: 'Giỏ hàng trống', message: 'Giỏ hàng không còn sản phẩm nào để đặt.' },
};

// POST /orders đặt cả giỏ → 1 đơn / seller → màn thành công
export async function placeOrder() {
  let orders: Order[];
  try {
    orders = await authed('/checkout', (token) => api<Order[]>('/orders', { method: 'POST', token }));
  } catch (error) {
    unstable_rethrow(error);
    return (error instanceof ApiError && PLACE_ERRORS[error.status]) || { title: 'Đặt hàng thất bại', message: errorMessage(error) };
  }
  // Giỏ đã trống → làm mới số giỏ trên Header
  refresh();
  redirect(`/checkout/success?ids=${orders.map((order) => order.id).join(',')}`);
}

// Đổi trạng thái đơn: buyer chỉ huỷ khi PENDING, seller theo luồng (backend kiểm tra quyền + bước hợp lệ)
export async function changeOrderStatus(id: string, status: OrderStatus, next: string) {
  try {
    await authed(next, (token) => api(`/orders/${id}/status`, { method: 'PATCH', token, body: JSON.stringify({ status }) }));
  } catch (error) {
    unstable_rethrow(error);
    // 400 bước không hợp lệ / 403 buyer huỷ khi đã qua PENDING / 409 đổi đồng thời: bên kia vừa cập nhật đơn
    const changed = error instanceof ApiError && [400, 403, 409].includes(error.status);
    if (changed) refresh();
    return { error: changed ? 'Đơn vừa được cập nhật, không thể thực hiện thao tác này.' : errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
