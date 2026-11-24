// Kiểu dữ liệu trả về từ backend (xem docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md)
import type { Carrier, OrderStatus, PaymentMethod, PaymentStatus, Role } from '@ecommerce/shared';

export type { Carrier, OrderStatus, PaymentMethod, PaymentStatus, Role };

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Category {
  id: string;
  name: string;
  createdAt?: string; // chỉ có ở GET /categories
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: string;
  stock: number;
  imageUrl: string | null;
  sellerId: string;
  categoryId: string | null;
  category: Category | null;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: Product | null;
}

export interface Cart {
  items: CartItem[];
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: string;
  quantity: number;
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: string;
  shippingFee: string;
  discountTotal: string;
  total: string; // tổng thanh toán (đã gồm phí ship)
  // Snapshot địa chỉ giao (null: đơn cũ)
  shippingName: string | null;
  shippingPhone: string | null;
  shippingAddress: string | null;
  carrier: Carrier | null;
  trackingCode: string | null;
  estimatedDelivery: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: OrderItem[];
  history?: OrderHistory[]; // chỉ GET /orders/:id, mới nhất trước
  createdAt: string;
  updatedAt: string;
}

export interface OrderHistory {
  id: string;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
}

// POST /orders/preview: tiền do server tính theo giỏ hiện tại
export interface CheckoutPreview {
  groups: { sellerId: string; subtotal: string; shippingFee: string; freeShippingRemaining: string; discountTotal: string; total: string }[];
  subtotal: string;
  shippingFee: string;
  discountTotal: string;
  total: string;
  unavailable: { productId: string; reason: 'NOT_FOUND' | 'OUT_OF_STOCK' | 'NOT_ENOUGH' }[];
}

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
  createdAt: string;
  hasPassword: boolean; // false = tài khoản chỉ đăng nhập Google
}

export interface PublicUser {
  id: string;
  fullName: string | null;
  role: Role;
}

// Sổ địa chỉ (GET /auth/addresses)
export interface AddressInput {
  fullName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  isDefault?: boolean;
}

export interface Address extends AddressInput {
  id: string;
  isDefault: boolean;
}
