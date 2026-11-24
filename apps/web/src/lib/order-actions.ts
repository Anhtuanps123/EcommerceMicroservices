'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import { authed } from './session';
import type { Address, Carrier, Order, OrderStatus } from './types';

// Lỗi đặt hàng theo status (Figma: Checkout — Lỗi)
const PLACE_ERRORS: Record<number, { title: string; message: string }> = {
  409: {
    title: 'Không đủ hàng / đặt trùng',
    message: 'Một số sản phẩm không đủ số lượng hoặc đơn đã được đặt. Vui lòng kiểm tra lại giỏ hàng.',
  },
  404: { title: 'Sản phẩm không còn bán', message: 'Giỏ hàng có sản phẩm đã bị người bán xoá. Hãy xoá sản phẩm đó rồi đặt lại.' },
  400: { title: 'Giỏ hàng trống', message: 'Giỏ hàng không còn sản phẩm nào để đặt.' },
  422: { title: 'Chưa chọn địa chỉ', message: 'Địa chỉ nhận hàng không còn tồn tại, vui lòng chọn lại.' },
};

// POST /orders đặt cả giỏ → 1 đơn / seller → màn thành công
// addressId: địa chỉ trong sổ (lấy lại từ Auth, không tin dữ liệu client) → Order lưu snapshot
// checkoutId: tạo 1 lần khi mở Checkout → bấm lại / retry không tạo đơn trùng; tiền do Order Service tính
export async function placeOrder(addressId: string, checkoutId: string) {
  let orders: Order[];
  try {
    orders = await authed('/checkout', async (token) => {
      const address = (await api<Address[]>('/auth/addresses', { token })).find((item) => item.id === addressId);
      if (!address) throw new ApiError(422, 'address');
      const { fullName, phone, province, district, ward, street } = address;
      return api<Order[]>('/orders', {
        method: 'POST',
        token,
        body: JSON.stringify({ checkoutId, paymentMethod: 'COD', shippingAddress: { fullName, phone, province, district, ward, street } }),
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return (error instanceof ApiError && PLACE_ERRORS[error.status]) || { title: 'Đặt hàng thất bại', message: errorMessage(error) };
  }
  // Giỏ đã trống → làm mới số giỏ trên Header
  refresh();
  redirect(`/checkout/success?ids=${orders.map((order) => order.id).join(',')}`);
}

// Đổi trạng thái đơn: buyer chỉ huỷ khi PENDING, seller theo luồng (backend kiểm tra quyền + bước hợp lệ)
// SHIPPING bắt buộc shipping (đơn vị + mã vận đơn, ngày dự kiến tuỳ chọn)
export async function changeOrderStatus(
  id: string,
  status: OrderStatus,
  next: string,
  shipping?: { carrier: Carrier; trackingCode: string; estimatedDelivery?: string },
) {
  try {
    await authed(next, (token) => api(`/orders/${id}/status`, { method: 'PATCH', token, body: JSON.stringify({ status, shipping }) }));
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
