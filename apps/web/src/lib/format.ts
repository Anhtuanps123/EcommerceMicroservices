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
