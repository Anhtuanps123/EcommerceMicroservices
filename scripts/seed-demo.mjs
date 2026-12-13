// Seed data demo qua API Gateway (đi đúng luồng nghiệp vụ, không ghi thẳng DB)
// Chạy: pnpm seed:demo   (cần đủ 5 service + Docker; chạy lại sẽ bỏ qua nếu đã seed)
// Env: API_URL (mặc định http://localhost:3000), ADMIN_EMAIL / ADMIN_PASSWORD (mặc định admin@test.com / 123456)
const API = process.env.API_URL ?? 'http://localhost:3000';
const PASSWORD = '123456';
const img = (seed) => `https://picsum.photos/seed/${seed}/600/600`;

async function call(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data?.message ?? data)}`);
  return data;
}

const login = async (email, password = PASSWORD) => (await call('POST', '/auth/login', null, { email, password })).accessToken;

// Đăng ký (đã có thì bỏ qua) → token; seller thì nâng role và lấy token mới
async function account(email, fullName, seller = false) {
  await call('POST', '/auth/register', null, { email, password: PASSWORD, fullName }).catch((e) => {
    if (!e.message.includes('409')) throw e;
  });
  const token = await login(email);
  if (!seller) return token;
  const me = await call('GET', '/auth/me', token);
  return me.role === 'SELLER' ? token : (await call('POST', '/auth/become-seller', token)).accessToken;
}

const days = (n) => new Date(Date.now() + n * 86_400_000).toISOString();

// Accounts
const admin = await login(process.env.ADMIN_EMAIL ?? 'admin@test.com', process.env.ADMIN_PASSWORD ?? PASSWORD);
const fashion = await account('shop.thoitrang@markethub.vn', 'Thời Trang Xinh', true);
const tech = await account('shop.congnghe@markethub.vn', 'Công Nghệ Số', true);
const buyerA = await account('buyer.an@markethub.vn', 'Nguyễn Văn An');
const buyerB = await account('buyer.binh@markethub.vn', 'Trần Thị Bình');
const fashionId = (await call('GET', '/auth/me', fashion)).id;
const techId = (await call('GET', '/auth/me', tech)).id;

if ((await call('GET', `/products?sellerId=${fashionId}&limit=1`)).total > 0) {
  console.log('Đã có data demo (shop Thời Trang Xinh có sản phẩm) → bỏ qua.');
  process.exit(0);
}

// Categories (ADMIN), trùng tên → dùng lại
const existing = await call('GET', '/categories');
const category = {};
for (const name of ['Thời trang nam', 'Thời trang nữ', 'Giày dép', 'Phụ kiện', 'Điện thoại & Phụ kiện', 'Máy tính & Laptop', 'Nhà cửa & Đời sống']) {
  category[name] = existing.find((c) => c.name === name)?.id ?? (await call('POST', '/categories', admin, { name })).id;
}

// Products
const variants = (groups, price, stock, skuPrefix) => ({
  variantGroups: groups,
  variants: groups[0].options.flatMap((one, i) =>
    (groups[1]?.options ?? [undefined]).map((two, j) => ({
      option1: one,
      ...(two && { option2: two }),
      sku: `${skuPrefix}-${i}${j}`,
      price: price + j * 10_000,
      stock,
    })),
  ),
});

const fashionProducts = [
  { name: 'Áo thun cotton basic unisex', price: 159_000, category: 'Thời trang nam', ...variants([{ name: 'Màu', options: ['Trắng', 'Đen'] }, { name: 'Size', options: ['M', 'L', 'XL'] }], 159_000, 30, 'AT') },
  { name: 'Quần jean slim fit', price: 389_000, category: 'Thời trang nam', ...variants([{ name: 'Size', options: ['29', '30', '31', '32'] }], 389_000, 15, 'QJ') },
  { name: 'Áo sơ mi linen tay dài', price: 299_000, originalPrice: 399_000, stock: 40, category: 'Thời trang nam' },
  { name: 'Váy hoa nhí dáng xoè', price: 349_000, category: 'Thời trang nữ', ...variants([{ name: 'Size', options: ['S', 'M', 'L'] }], 349_000, 20, 'VH') },
  { name: 'Áo khoác gió chống nắng', price: 259_000, stock: 50, category: 'Thời trang nữ' },
  { name: 'Chân váy chữ A công sở', price: 219_000, stock: 35, category: 'Thời trang nữ' },
  { name: 'Giày sneaker trắng cổ thấp', price: 529_000, category: 'Giày dép', ...variants([{ name: 'Size', options: ['39', '40', '41', '42'] }], 529_000, 12, 'GS') },
  { name: 'Dép quai ngang êm chân', price: 129_000, originalPrice: 159_000, stock: 80, category: 'Giày dép' },
  { name: 'Túi tote canvas in chữ', price: 149_000, stock: 60, category: 'Phụ kiện' },
  { name: 'Mũ lưỡi trai thêu logo', price: 99_000, stock: 70, category: 'Phụ kiện' },
];
const techProducts = [
  { name: 'Tai nghe Bluetooth chống ồn', price: 890_000, category: 'Điện thoại & Phụ kiện', ...variants([{ name: 'Màu', options: ['Đen', 'Trắng'] }], 890_000, 25, 'TN') },
  { name: 'Sạc nhanh USB-C 20W', price: 190_000, originalPrice: 290_000, stock: 100, category: 'Điện thoại & Phụ kiện' },
  { name: 'Cáp USB-C to C 1m bọc dù', price: 79_000, stock: 150, category: 'Điện thoại & Phụ kiện' },
  { name: 'Ốp lưng silicon chống sốc', price: 69_000, stock: 120, category: 'Điện thoại & Phụ kiện' },
  { name: 'Bàn phím cơ 87 phím', price: 1_090_000, category: 'Máy tính & Laptop', ...variants([{ name: 'Switch', options: ['Red', 'Blue', 'Brown'] }], 1_090_000, 10, 'BP') },
  { name: 'Chuột không dây silent', price: 249_000, stock: 60, category: 'Máy tính & Laptop' },
  { name: 'Ổ cứng SSD NVMe 512GB', price: 1_290_000, originalPrice: 1_590_000, stock: 20, category: 'Máy tính & Laptop' },
  { name: 'Đế tản nhiệt laptop 2 quạt', price: 320_000, stock: 30, category: 'Máy tính & Laptop' },
  { name: 'Loa Bluetooth mini chống nước', price: 459_000, originalPrice: 690_000, stock: 40, category: 'Nhà cửa & Đời sống' },
  { name: 'Đèn bàn LED chống cận', price: 359_000, stock: 25, category: 'Nhà cửa & Đời sống' },
];

async function createProducts(token, list, prefix) {
  const created = [];
  for (const [i, { category: name, ...product }] of list.entries()) {
    created.push(
      await call('POST', '/products', token, {
        ...product,
        description: `${product.name} chính hãng, giao nhanh toàn quốc. Đổi trả trong 7 ngày nếu lỗi do nhà sản xuất.`,
        categoryId: category[name],
        images: [img(`${prefix}${i}a`), img(`${prefix}${i}b`), img(`${prefix}${i}c`)],
      }),
    );
  }
  return created;
}
const [shirt, jeans, linen, dress] = await createProducts(fashion, fashionProducts, 'mh-fashion-');
const [headphone, charger, , , keyboard, mouse, ssd] = await createProducts(tech, techProducts, 'mh-tech-');

// Addresses
const address = (recipient, street, ward, district, province) => ({ recipient, phone: '0901234567', street, ward, district, province });
const addrA = await call('POST', '/auth/addresses', buyerA, address('Nguyễn Văn An', '12 Nguyễn Huệ', 'Phường Bến Nghé', 'Quận 1', 'TP. Hồ Chí Minh'));
await call('POST', '/auth/addresses', buyerA, address('Nguyễn Văn An (công ty)', '81 Cách Mạng Tháng 8', 'Phường Bến Thành', 'Quận 1', 'TP. Hồ Chí Minh'));
const addrB = await call('POST', '/auth/addresses', buyerB, address('Trần Thị Bình', '25 Lý Thường Kiệt', 'Phường Hàng Bài', 'Quận Hoàn Kiếm', 'Hà Nội'));

// Vouchers: shop + MarketHub (ADMIN)
const voucher = (code, type, value, extra = {}) => ({ code, type, value, startsAt: days(-1), endsAt: days(90), usageLimit: 100, ...extra });
await call('POST', '/vouchers', fashion, voucher('XINH20K', 'AMOUNT', 20_000, { minOrder: 200_000 }));
await call('POST', '/vouchers', tech, voucher('CONGNGHE10', 'PERCENT', 10, { maxDiscount: 100_000, minOrder: 500_000 }));
await call('POST', '/vouchers', admin, voucher('FREESHIP30K', 'FREESHIP', 30_000));
await call('POST', '/vouchers', admin, voucher('MARKETHUB50K', 'AMOUNT', 50_000, { minOrder: 1_000_000 }));

// Orders (Mua ngay: 1 đơn / sản phẩm), đẩy tới đủ trạng thái
const order = async (buyer, addressId, product, quantity, voucherCode, variantIndex = 0) =>
  (
    await call('POST', '/orders', buyer, {
      addressId,
      buyNow: { productId: product.id, quantity, ...(product.variants?.length && { variantId: product.variants[variantIndex].id }) },
      ...(voucherCode && { vouchers: [{ sellerId: product.sellerId, code: voucherCode }] }),
    })
  )[0];
const status = (token, id, body) => call('PATCH', `/orders/${id}/status`, token, body);
const ship = (token, id, carrier, trackingCode) => status(token, id, { status: 'SHIPPING', carrier, trackingCode, estimatedDelivery: days(3) });
const deliver = async (token, id, carrier, code) => {
  await status(token, id, { status: 'CONFIRMED' });
  await ship(token, id, carrier, code);
  return status(token, id, { status: 'DELIVERED' });
};

await order(buyerA, addrA.id, shirt, 2, null, 1); // PENDING
const confirmed = await order(buyerA, addrA.id, jeans, 1, 'XINH20K', 2);
await status(fashion, confirmed.id, { status: 'CONFIRMED' });
const shipping = await order(buyerA, addrA.id, keyboard, 1, 'CONGNGHE10', 2);
await status(tech, shipping.id, { status: 'CONFIRMED' });
await ship(tech, shipping.id, 'GHN', 'GHN5Y8K2LQ');
const cancelled = await order(buyerA, addrA.id, charger, 1);
await status(buyerA, cancelled.id, { status: 'CANCELLED' });

// Đã giao → đánh giá + seller phản hồi
const reviewed = await order(buyerA, addrA.id, headphone, 1);
await deliver(tech, reviewed.id, 'GHTK', 'GHTK-S1928374');
const review = await call('POST', '/reviews', buyerA, {
  orderItemId: reviewed.items[0].id,
  rating: 5,
  content: 'Tai nghe chống ồn tốt, pin trâu, giao hàng nhanh. Rất đáng tiền!',
  images: [img('mh-review-1')],
});
await call('POST', `/reviews/${review.id}/reply`, tech, { reply: 'Cảm ơn bạn đã ủng hộ shop, chúc bạn nghe nhạc vui vẻ!' });

const mouseOrder = await order(buyerB, addrB.id, mouse, 1, 'FREESHIP30K'); // < 500k mới tính phí ship
await deliver(tech, mouseOrder.id, 'Viettel Post', 'VTP0099887766');
await call('POST', '/reviews', buyerB, { orderItemId: mouseOrder.items[0].id, rating: 4, content: 'Chuột bấm êm, kết nối ổn định.', anonymous: true });

const ssdOrder = await order(buyerB, addrB.id, ssd, 1, 'MARKETHUB50K');
await deliver(tech, ssdOrder.id, 'J&T Express', 'JT8800112233');

// Đã giao → yêu cầu trả hàng (chờ seller duyệt)
const returned = await order(buyerB, addrB.id, dress, 1, null, 1);
await deliver(fashion, returned.id, 'GHN', 'GHN7Q3M9ZT');
await call('POST', '/returns', buyerB, {
  orderId: returned.id,
  items: [{ orderItemId: returned.items[0].id, quantity: 1 }],
  reason: 'Sản phẩm không đúng size',
  description: 'Váy size M nhưng mặc chật như size S, muốn trả hàng hoàn tiền.',
  images: [img('mh-return-1')],
  bankName: 'Vietcombank',
  bankAccount: '0011223344',
  accountHolder: 'TRAN THI BINH',
});

// Giỏ hàng có sẵn cho buyer A
await call('POST', '/cart/items', buyerA, { productId: linen.id, quantity: 1 });
await call('POST', '/cart/items', buyerA, { productId: mouse.id, quantity: 2 });

console.log(`Seed xong (${API}). Mật khẩu tất cả tài khoản: ${PASSWORD}
- ADMIN:  ${process.env.ADMIN_EMAIL ?? 'admin@test.com'}
- SELLER: shop.thoitrang@markethub.vn (Thời Trang Xinh), shop.congnghe@markethub.vn (Công Nghệ Số)
- BUYER:  buyer.an@markethub.vn (giỏ 2 sp, đơn chờ xác nhận / đã xác nhận / đang giao / đã giao + đánh giá / đã huỷ)
          buyer.binh@markethub.vn (đơn đã giao + đánh giá ẩn danh, yêu cầu trả hàng chờ duyệt)
- 7 danh mục, 20 sản phẩm (5 có biến thể), voucher XINH20K, CONGNGHE10, FREESHIP30K, MARKETHUB50K`);
