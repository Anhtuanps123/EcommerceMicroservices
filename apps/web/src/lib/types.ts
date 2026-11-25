// Kiểu dữ liệu trả về từ backend (xem docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md)
import type { OrderStatus, Role } from '@ecommerce/shared';

export type { OrderStatus, Role };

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
  total: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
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
