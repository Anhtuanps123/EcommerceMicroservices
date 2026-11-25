// Type + hằng số dùng chung giữa các service (không chứa logic)

// Auth
export type Role = 'BUYER' | 'SELLER' | 'ADMIN';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

// RabbitMQ: Order Service publish, Realtime consume
export const ORDER_EXCHANGE = 'orders';
export const ORDER_CREATED = 'order.created';
export const ORDER_STATUS_CHANGED = 'order.status_changed';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';

export interface OrderEvent {
  buyerId: string;
  sellerId: string;
}

export interface OrderStatusChangedEvent extends OrderEvent {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
  changedBy: string;
}

// Vận chuyển (10.2): phí cố định mỗi đơn (1 seller), miễn phí khi tạm tính đơn ≥ ngưỡng
export const SHIPPING_FEE = 30000;
export const FREE_SHIPPING_MIN = 500000;
export const shippingFee = (subtotal: number) => (subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE);

export type PaymentMethod = 'COD';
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
