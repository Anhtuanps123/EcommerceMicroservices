// Kiểu dữ liệu trả về từ backend (xem docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md)
import type { OrderStatus, PaymentMethod, PaymentStatus, ReturnStatus, Role } from '@ecommerce/shared';

export type { OrderStatus, PaymentMethod, PaymentStatus, ReturnStatus, Role };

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
  images?: { id: string; url: string; position: number }[];
  variantGroups?: VariantGroup[] | null;
  variants?: ProductVariant[]; // chỉ có ở chi tiết
}

export interface VariantGroup {
  name: string;
  options: string[];
}

export interface ProductVariant {
  id: string;
  option1: string;
  option2: string | null;
  sku: string;
  price: string;
  stock: number;
}

export interface CartItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  selected: boolean;
  product: Product | null;
  variant: ProductVariant | null;
}

// Mua ngay → /checkout?buy=&variant=&qty=
export interface BuyNow {
  productId: string;
  variantId?: string;
  quantity: number;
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
  variantId: string | null;
  variantLabel: string | null;
  sku: string | null;
  review?: Review | null;
}

export interface Review {
  id: string;
  orderItemId: string;
  productId: string;
  sellerId: string;
  buyerId: string | null; // null = ẩn danh (API public)
  variantLabel: string | null;
  rating: number;
  content: string | null;
  images: string[];
  anonymous: boolean;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  orderItem?: { name: string };
}

export interface ReviewList {
  items: Review[];
  total: number;
  page: number;
  limit: number;
  summary?: { average: number; count: number; distribution: number[] };
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  subtotal: string;
  shippingFee: string;
  discount: string;
  shippingDiscount: string;
  voucherCode: string | null;
  total: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  carrier: string | null;
  trackingCode: string | null;
  estimatedDelivery: string | null;
  history?: { id: string; status: OrderStatus; changedBy: string; createdAt: string }[]; // chỉ có ở chi tiết
  recipient: string | null;
  phone: string | null;
  address: string | null;
  items: OrderItem[];
  returnRequest?: { id: string; status: ReturnStatus } | null; // chỉ có ở chi tiết
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  recipient: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  isDefault: boolean;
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
  followers?: number; // chỉ có ở GET /auth/users/:id
}

export interface FollowStatus {
  following: boolean;
  followers: number;
}

export interface FollowedShop extends PublicUser {
  followers: number;
  followedAt: string;
}

export type VoucherType = 'AMOUNT' | 'PERCENT' | 'FREESHIP';

// sellerId null = voucher MarketHub
export interface Voucher {
  id: string;
  code: string;
  sellerId: string | null;
  type: VoucherType;
  value: string;
  maxDiscount: string | null;
  minOrder: string;
  startsAt: string;
  endsAt: string;
  usageLimit: number;
  usedCount: number;
}

// GET /vouchers/available: kèm lý do không dùng được + số tiền giảm dự kiến
export interface AvailableVoucher extends Voucher {
  error: string | null;
  discount: number;
  shippingDiscount: number;
}

// Trả hàng (10.7)
export interface ReturnRequest {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  status: ReturnStatus;
  reason: string;
  description: string | null;
  images: string[];
  refundAmount: string;
  bankName: string;
  bankAccount: string;
  accountHolder: string;
  rejectReason: string | null;
  carrier: string | null;
  trackingCode: string | null;
  deadline: string;
  createdAt: string;
  items: { id: string; orderItemId: string; quantity: number; orderItem: { name: string; variantLabel: string | null; price: string; quantity: number; productId: string } }[];
  history?: { id: string; status: ReturnStatus; changedBy: string; note: string | null; createdAt: string }[]; // chỉ có ở chi tiết
}

export interface ReturnList {
  items: ReturnRequest[];
  total: number;
  page: number;
  limit: number;
}

// POST /orders/:id/reorder (10.13)
export interface ReorderResult {
  added: { productId: string; name: string; quantity: number }[];
  skipped: { productId: string; name: string; reason: string }[];
}
