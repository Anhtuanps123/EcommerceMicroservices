import { PAYMENT_TIMEOUT_MINUTES } from '@ecommerce/shared';
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

// "1290000.00" → "1.290.000 ₫"
export const formatPrice = (price: string | number) => vnd.format(Number(price));

// Chưa có tên shop: dùng fullName của seller, null → "Người bán #3F9A21"
export const shopName = (user: { fullName: string | null } | null | undefined, sellerId: string) =>
  user?.fullName ?? `Người bán #${sellerId.slice(0, 6).toUpperCase()}`;

export const buyerName = (user: { fullName: string | null } | null | undefined, buyerId: string) =>
  user?.fullName ?? `Người mua #${buyerId.slice(0, 6).toUpperCase()}`;

// "a1b2c3d4-..." → "#A1B2C3"
export const orderCode = (id: string) => `#${id.slice(0, 6).toUpperCase()}`;

// "28/10/2026 14:32"
export const formatDateTime = (date: string) => {
  const value = new Date(date);
  return `${value.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${value.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
};

// Nhãn + màu Badge theo trạng thái đơn (FIGMA_UI.md bảng Component)
export const ORDER_STATUS = {
  PENDING: { label: 'Chờ xác nhận', tone: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'info' },
  SHIPPING: { label: 'Đang giao', tone: 'brand' },
  DELIVERED: { label: 'Đã giao', tone: 'success' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
} as const;

export const RETURN_STATUS = {
  REQUESTED: { label: 'Chờ người bán xử lý', tone: 'warning' },
  APPROVED: { label: 'Đã chấp nhận', tone: 'info' },
  REJECTED: { label: 'Bị từ chối', tone: 'neutral' },
  SHIPPED_BACK: { label: 'Đang gửi hàng về', tone: 'brand' },
  RECEIVED: { label: 'Người bán đã nhận hàng', tone: 'info' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'success' },
} as const;

export const RETURN_REASONS = ['Hàng lỗi / hư hỏng', 'Giao sai sản phẩm / phân loại', 'Thiếu hàng', 'Hàng khác mô tả', 'Không còn nhu cầu'];

// "Đỏ · XL"
export const variantLabel = (variant: { option1: string; option2: string | null }) => [variant.option1, variant.option2].filter(Boolean).join(' · ');

// "Giảm 50.000 ₫" / "Giảm 10% (tối đa 20.000 ₫)" / "Giảm phí ship 30.000 ₫"
export function voucherText(voucher: { type: string; value: string | number; maxDiscount: string | number | null }) {
  if (voucher.type === 'FREESHIP') return `Giảm phí ship ${formatPrice(voucher.value)}`;
  if (voucher.type === 'PERCENT') return `Giảm ${Number(voucher.value)}%${voucher.maxDiscount ? ` (tối đa ${formatPrice(voucher.maxDiscount)})` : ''}`;
  return `Giảm ${formatPrice(voucher.value)}`;
}

// Thanh toán (9.6): đơn online chưa trả → hạn PAYMENT_TIMEOUT_MINUTES kể từ lúc đặt, quá hạn hệ thống tự huỷ
export const PAYMENT_METHOD = { COD: 'Thanh toán khi nhận hàng (COD)', VNPAY: 'VNPay', MOMO: 'Ví MoMo' } as const;
export const PAYMENT_STATUS = { UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', CANCELLED: 'Đã huỷ', REFUNDED: 'Đã hoàn tiền' } as const;
export const awaitingPayment = (order: { status: string; paymentMethod: string; paymentStatus: string }) =>
  order.status === 'PENDING' && order.paymentMethod !== 'COD' && order.paymentStatus === 'UNPAID';
export const paymentDeadline = (order: { createdAt: string }) => new Date(new Date(order.createdAt).getTime() + PAYMENT_TIMEOUT_MINUTES * 60_000);
