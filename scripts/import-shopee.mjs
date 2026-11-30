// Import sản phẩm Shopee VN (66 sp, mẫu miễn phí Bright Data: github.com/luminati-io/Shopee-dataset-samples)
// qua API Gateway: tải ảnh → upload /media/images → tạo sp (phân loại → biến thể cùng giá)
// Chạy: pnpm import:shopee   (cần đủ 5 service; sp trùng tên trong shop → bỏ qua, chạy lại an toàn)
// Env: API_URL (mặc định http://localhost:3000), ADMIN_EMAIL / ADMIN_PASSWORD
import { readFileSync } from 'node:fs';

const API = process.env.API_URL ?? 'http://localhost:3000';
const PASSWORD = '123456';
const products = JSON.parse(readFileSync(new URL('./data/shopee-vn.json', import.meta.url), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, path, token, body, form) {
  for (;;) {
    const res = await fetch(API + path, {
      method,
      headers: { ...(!form && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) },
      body: form ?? (body && JSON.stringify(body)),
    });
    // Rate limit Gateway → chờ theo Retry-After rồi gửi lại
    if (res.status === 429) {
      await sleep(Number(res.headers.get('retry-after') ?? 5) * 1000);
      continue;
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data?.message ?? data)}`);
    return data;
  }
}

const login = async (email, password = PASSWORD) => (await call('POST', '/auth/login', null, { email, password })).accessToken;

async function seller(email, fullName) {
  await call('POST', '/auth/register', null, { email, password: PASSWORD, fullName }).catch((e) => {
    if (!e.message.includes('409')) throw e;
  });
  const token = await login(email);
  const me = await call('GET', '/auth/me', token);
  return { id: me.id, token: me.role === 'SELLER' ? token : (await call('POST', '/auth/become-seller', token)).accessToken };
}

// Danh mục cấp 1 Shopee → danh mục MarketHub
const categoryName = {
  'Thời Trang Nữ': 'Thời trang nữ', 'Giày Dép Nữ': 'Giày dép', 'Giày Dép Nam': 'Giày dép',
  'Phụ Kiện Thời Trang': 'Phụ kiện', 'Thời trang trẻ em & trẻ sơ sinh': 'Mẹ & Bé',
  'Điện Thoại & Phụ Kiện': 'Điện thoại & Phụ kiện', 'Máy tính & Laptop': 'Máy tính & Laptop',
  'Thiết Bị Âm Thanh': 'Thiết bị âm thanh', 'Cameras & Flycam': 'Máy ảnh & Flycam',
  'Sắc Đẹp': 'Sắc đẹp', 'Nhà cửa & Đời sống': 'Nhà cửa & Đời sống', 'Thiết Bị Điện Gia Dụng': 'Điện gia dụng',
  'Thực phẩm và đồ uống': 'Bách hoá', 'Thể Thao & Dã Ngoại': 'Thể thao & Dã ngoại', 'Văn Phòng Phẩm': 'Văn phòng phẩm',
};
// Shop → danh mục MarketHub
const shops = [
  ['shop.thoitrang@markethub.vn', 'Thời Trang Xinh', ['Thời trang nữ', 'Giày dép', 'Phụ kiện', 'Mẹ & Bé']],
  ['shop.congnghe@markethub.vn', 'Công Nghệ Số', ['Điện thoại & Phụ kiện', 'Máy tính & Laptop', 'Thiết bị âm thanh', 'Máy ảnh & Flycam']],
  ['shop.mypham@markethub.vn', 'Mỹ Phẩm Xinh', ['Sắc đẹp']],
  ['shop.nhacua@markethub.vn', 'Góc Nhà Ấm', ['Nhà cửa & Đời sống', 'Điện gia dụng']],
  ['shop.tonghop@markethub.vn', 'Tạp Hoá 24h', ['Bách hoá', 'Thể thao & Dã ngoại', 'Văn phòng phẩm']],
];

// Phân loại Shopee → variantGroups (bỏ nhóm 1 lựa chọn, tối đa 10 lựa chọn / nhóm) + biến thể cùng giá
function variantsOf(p, index) {
  const groups = p.variations
    .filter((g) => g.name)
    .map((g) => ({ name: g.name.slice(0, 50), options: [...new Set(g.variations.map((o) => o.replace(/🔥/g, '').trim().slice(0, 50)).filter(Boolean))].slice(0, 10) }))
    .filter((g) => g.options.length > 1)
    .slice(0, 2);
  if (!groups.length) return {};
  return {
    variantGroups: groups,
    variants: groups[0].options.flatMap((one, i) =>
      (groups[1]?.options ?? [undefined]).map((two, j) => ({ option1: one, ...(two && { option2: two }), sku: `SPE${index}-${i}${j}`, price: p.price, stock: 20 })),
    ),
  };
}

// Danh mục (ADMIN), trùng tên → dùng lại
const admin = await login(process.env.ADMIN_EMAIL ?? 'admin@test.com', process.env.ADMIN_PASSWORD ?? PASSWORD);
const existing = await call('GET', '/categories');
const category = {};
for (const name of new Set(Object.values(categoryName))) {
  category[name] = existing.find((c) => c.name === name)?.id ?? (await call('POST', '/categories', admin, { name })).id;
}

let created = 0, skipped = 0, failed = 0;
for (const [email, fullName, categories] of shops) {
  const shop = await seller(email, fullName);
  // Tên sp đã có của shop (chạy lại không tạo trùng)
  const names = new Set();
  for (let page = 1; ; page++) {
    const { items, total } = await call('GET', `/products?sellerId=${shop.id}&limit=100&page=${page}`);
    items.forEach((p) => names.add(p.name));
    if (page * 100 >= total) break;
  }

  for (const [index, p] of products.entries()) {
    const name = categoryName[p.breadcrumb[0]];
    if (!categories.includes(name)) continue;
    if (names.has(p.title)) { skipped++; continue; }
    try {
      // Tải tối đa 9 ảnh → upload lên product-service
      const form = new FormData();
      for (const [i, url] of p.images.slice(0, 9).entries()) {
        const res = await fetch(url);
        if (res.ok) form.append('files', new Blob([await res.arrayBuffer()], { type: res.headers.get('content-type') ?? 'image/jpeg' }), `${i}.jpg`);
      }
      const images = form.has('files') ? (await call('POST', '/media/images', shop.token, null, form)).urls : [];
      await call('POST', '/products', shop.token, {
        name: p.title,
        description: `${p.description}${p.brand ? `\n\nThương hiệu: ${p.brand}` : ''}`,
        price: p.price,
        stock: p.stock ?? 50,
        categoryId: category[name],
        images,
        ...variantsOf(p, index),
      });
      created++;
      console.log(`✓ [${fullName}] ${p.title}`);
    } catch (e) {
      failed++;
      console.error(`✗ [${fullName}] ${p.title}: ${e.message}`);
    }
  }
}
console.log(`\nTạo ${created}, bỏ qua ${skipped} (đã có), lỗi ${failed}`);
process.exit(failed ? 1 : 0);
