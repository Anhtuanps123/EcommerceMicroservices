const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

// "1290000.00" → "1.290.000 ₫"
export const formatPrice = (price: string | number) => vnd.format(Number(price));

// Chưa có tên shop: dùng fullName của seller, null → "Người bán #3F9A21"
export const shopName = (user: { fullName: string | null } | null | undefined, sellerId: string) =>
  user?.fullName ?? `Người bán #${sellerId.slice(0, 6).toUpperCase()}`;
