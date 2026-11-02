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
