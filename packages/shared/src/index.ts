// Type + hằng số dùng chung giữa các service (không chứa logic)

// Auth
export type Role = 'BUYER' | 'SELLER' | 'ADMIN';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  sessionVersion: number;
}

const INSECURE_SECRET_VALUES = new Set([
  'change_this_secret',
  'change_this_internal_key',
  'your_jwt_secret',
  'your_internal_api_key',
  'changeme',
]);

/** Fail closed when a production process still uses missing, short, or documented sample secrets. */
export function assertProductionSecrets(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV !== 'production') return;

  for (const name of ['JWT_SECRET', 'INTERNAL_API_KEY'] as const) {
    const value = env[name]?.trim() ?? '';
    if (value.length < 32 || INSECURE_SECRET_VALUES.has(value.toLowerCase())) {
      throw new Error(`${name} must be a non-sample secret of at least 32 characters in production`);
    }
  }
}

// RabbitMQ: Order Service publish, Realtime consume
export const ORDER_EXCHANGE = 'orders';
export const ORDER_CREATED = 'order.created';
export const ORDER_STATUS_CHANGED = 'order.status_changed';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';

// Gửi kèm event khi chuyển SHIPPING (toast mã vận đơn)
export interface ShippingInfo {
  carrier: string;
  trackingCode: string;
  estimatedDelivery: string | null; // ISO
}

export interface OrderEvent {
  buyerId: string;
  sellerId: string;
}

export interface OrderStatusChangedEvent extends OrderEvent {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
  changedBy: string;
  items: { productId: string; variantId?: string; quantity: number }[];
  shipping?: ShippingInfo;
}

// Đánh giá mới (10.11): Product Service cộng điểm vào sản phẩm
export const REVIEW_CREATED = 'review.created';
export interface ReviewCreatedEvent {
  reviewId: string;
  productId: string;
  rating: number;
}

// Vận chuyển (10.2): phí cố định mỗi đơn (1 seller), miễn phí khi tạm tính đơn ≥ ngưỡng
export const SHIPPING_FEE = 30000;
export const FREE_SHIPPING_MIN = 500000;
export const shippingFee = (subtotal: number) => (subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE);

export type PaymentMethod = 'COD' | 'VNPAY' | 'MOMO';

// Thanh toán online (9.6): đơn chưa trả quá hạn → tự huỷ; đã trả → event cho buyer + seller
export const PAYMENT_TIMEOUT_MINUTES = 15;
export const ORDER_PAID = 'order.paid';
export interface OrderPaidEvent extends OrderEvent {
  orderId: string;
  paymentId: string;
  method: PaymentMethod;
}
export type PaymentStatus = 'UNPAID' | 'PAID' | 'CANCELLED' | 'REFUNDED';

// Trả hàng (10.7): yêu cầu trong 7 ngày sau giao, seller xử lý trong 48h (quá hạn tự chấp nhận)
export const RETURN_WINDOW_DAYS = 7;
export const RETURN_RESPONSE_HOURS = 48;
export const RETURN_CREATED = 'return.created';
export const RETURN_STATUS_CHANGED = 'return.status_changed';
export type ReturnStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'SHIPPED_BACK' | 'RECEIVED' | 'REFUNDED';

export interface ReturnStatusChangedEvent extends OrderEvent {
  returnId: string;
  orderId: string;
  from: ReturnStatus | null;
  to: ReturnStatus;
  changedBy: string;
}

export { callService, type ServiceCallOptions } from './service-call.js';

// Chat (10.9): Realtime Service lưu tin → exchange `chat` → mọi instance đẩy socket tới buyer + seller
export const CHAT_EXCHANGE = 'chat';
export const CHAT_MESSAGE = 'chat.message';
export const CHAT_READ = 'chat.read';
export interface ChatEvent {
  conversationId: string;
  buyerId: string;
  sellerId: string;
}
