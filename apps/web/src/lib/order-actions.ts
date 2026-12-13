'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';
import type { Address, BuyNow, Order, OrderStatus, PaymentMethod, ReorderResult } from './types';

// Lỗi đặt hàng theo status (Figma: Checkout — Lỗi)
const PLACE_ERRORS: Record<number, { title: string; message: string }> = {
  409: {
    title: 'Không đủ hàng / đặt trùng',
    message: 'Một số sản phẩm không đủ số lượng hoặc đơn đã được đặt. Vui lòng kiểm tra lại giỏ hàng.',
  },
  404: { title: 'Sản phẩm không còn bán', message: 'Giỏ hàng có sản phẩm đã bị người bán xoá. Hãy xoá sản phẩm đó rồi đặt lại.' },
  400: { title: 'Không thể đặt hàng', message: 'Địa chỉ nhận hàng hoặc giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi đặt.' },
};

// POST /orders: item đã tick trong giỏ (hoặc buyNow 1 sp) → 1 đơn / seller → màn thành công
// Online (VNPay / MoMo): tạo đơn xong tạo giao dịch → chuyển sang cổng; tạo giao dịch lỗi → màn thành công kèm nút Thanh toán
export async function placeOrder(addressId: string, buyNow?: BuyNow, vouchers: { sellerId: string; code: string }[] = [], idempotencyKey?: string, paymentMethod: PaymentMethod = 'COD') {
  let orders: Order[];
  try {
    orders = await authed('/checkout', (token) =>
      api<Order[]>('/orders', { method: 'POST', token, headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined, body: JSON.stringify({ addressId, buyNow, vouchers, paymentMethod }) }),
    );
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 409 && /still processing/i.test(error.message))
      return { title: 'Đơn đang được xử lý', message: 'Vui lòng thử lại sau ít giây. Giữ nguyên thao tác đặt hàng này.', retrySameKey: true };
    if (error instanceof ApiError && error.status === 503)
      return { title: 'Chưa xác nhận được kết quả', message: 'Kết nối tạm thời gián đoạn. Hãy thử lại để kiểm tra cùng yêu cầu đặt hàng.', retrySameKey: true };
    // Lỗi voucher (backend trả "<MÃ>: <lý do>" tiếng Việt): hết hạn / hết lượt / đã dùng / không đủ điều kiện
    if (error instanceof ApiError && /^[A-Z0-9_-]{4,20}: /.test(error.message))
      return { title: 'Voucher không dùng được', message: `${error.message}. Hãy chọn voucher khác hoặc bỏ voucher.` };
    return (error instanceof ApiError && PLACE_ERRORS[error.status]) || { title: 'Đặt hàng thất bại', message: errorMessage(error) };
  }
  // Giỏ đổi → làm mới số giỏ trên Header
  refresh();
  const ids = orders.map((order) => order.id);
  if (paymentMethod !== 'COD' && orders.every((order) => order.status === 'PENDING' && order.paymentStatus === 'UNPAID')) {
    const payment = await createPayment(ids, paymentMethod);
    if ('payUrl' in payment) redirect(payment.payUrl);
  }
  redirect(`/checkout/success?ids=${ids.join(',')}`);
}

async function createPayment(orderIds: string[], method: PaymentMethod) {
  try {
    return await authed('/orders', (token) => api<{ id: string; payUrl: string }>('/payments', { method: 'POST', token, body: JSON.stringify({ orderIds, method }) }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}

// Thanh toán / thanh toán lại các đơn online chưa trả (chi tiết đơn, màn kết quả)
export async function payOrders(orderIds: string[], method: PaymentMethod) {
  const payment = await createPayment(orderIds, method);
  if ('error' in payment) {
    refresh();
    return payment;
  }
  redirect(payment.payUrl);
}

export async function saveAddress(value: Omit<Address, 'id'>, id?: string) {
  try {
    const address = await authed('/checkout', (token) => api<Address>(id ? `/auth/addresses/${id}` : '/auth/addresses', {
      method: id ? 'PUT' : 'POST', token, body: JSON.stringify(value),
    }));
    refresh();
    return { address };
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}

export async function deleteAddress(id: string) {
  try {
    await authed('/checkout', (token) => api(`/auth/addresses/${id}`, { method: 'DELETE', token }));
    refresh();
    return { error: undefined };
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}

// Đổi trạng thái đơn: buyer chỉ huỷ khi PENDING, seller theo luồng (backend kiểm tra quyền + bước hợp lệ)
// shipping: đơn vị vận chuyển + mã vận đơn (+ ngày dự kiến) khi chuyển SHIPPING
export async function changeOrderStatus(
  id: string,
  status: OrderStatus,
  next: string,
  shipping?: { carrier: string; trackingCode: string; estimatedDelivery?: string },
) {
  try {
    await authed(next, (token) => api(`/orders/${id}/status`, { method: 'PATCH', token, body: JSON.stringify({ status, ...shipping }) }));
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

// Mua lại (10.13): thêm item còn bán vào giỏ → { added, skipped } để báo item bị bỏ qua
export async function reorder(id: string, next: string) {
  try {
    const result = await authed(next, (token) => api<ReorderResult>(`/orders/${id}/reorder`, { method: 'POST', token }));
    refresh();
    return { result };
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
}
