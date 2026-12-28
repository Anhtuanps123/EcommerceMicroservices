// Import sp Shopee đã xuất chi tiết (scripts/data/shopee-detail/<slug>.json, đã lọc, 9.64) vào MarketHub qua Gateway
// pnpm import:shopee:detail -- [--dry-run] [--category slug,slug] [--limit N] | --rollback captures/import-<ngày>.json
// Env: API_URL (mặc định http://localhost:3000), ADMIN_EMAIL / ADMIN_PASSWORD
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { call, login, PASSWORD, productNames, seller, uploadImages } from './lib/markethub-api.mjs';
import { productDtoErrors, toCreateProduct, uniqueName } from './shopee-export-mapping.mjs';

// Log nhập (chống trùng, rollback) ở captures/ (gitignore)
const root = new URL('../captures/', import.meta.url);
mkdirSync(root, { recursive: true });
const dataDir = new URL('data/shopee-detail/', import.meta.url);
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? undefined : process.argv[i + 1];
};
const dryRun = process.argv.includes('--dry-run');
const slugs = arg('--category')?.split(',');
const limit = arg('--limit') ? Number(arg('--limit')) : Infinity;

// Shop → danh mục MarketHub (5 shop của import-shopee.mjs + Thời trang nam)
const shops = [
  ['shop.thoitrang@markethub.vn', 'Thời Trang Xinh', ['Thời trang nữ', 'Giày dép', 'Phụ kiện', 'Mẹ & Bé']],
  ['shop.thoitrangnam@markethub.vn', 'Thời Trang Nam', ['Thời trang nam']],
  ['shop.congnghe@markethub.vn', 'Công Nghệ Số', ['Điện thoại & Phụ kiện', 'Máy tính & Laptop', 'Thiết bị âm thanh', 'Máy ảnh & Flycam']],
  ['shop.mypham@markethub.vn', 'Mỹ Phẩm Xinh', ['Sắc đẹp']],
  ['shop.nhacua@markethub.vn', 'Góc Nhà Ấm', ['Nhà cửa & Đời sống', 'Điện gia dụng']],
  ['shop.tonghop@markethub.vn', 'Tạp Hoá 24h', ['Bách hoá', 'Thể thao & Dã ngoại', 'Văn phòng phẩm']],
];
const shopOf = (category) => shops.find(([, , categories]) => categories.includes(category));

// Rollback: xoá sp theo log bằng token shop
const rollbackFile = arg('--rollback');
if (rollbackFile) {
  const log = JSON.parse(readFileSync(rollbackFile, 'utf8'));
  const tokens = {};
  let deleted = 0, failed = 0;
  for (const [key, entry] of Object.entries(log.items)) {
    try {
      tokens[entry.seller] ??= await login(entry.seller, PASSWORD);
      await call('DELETE', `/products/${entry.productId}`, tokens[entry.seller]).catch((e) => {
        if (!e.message.includes('404')) throw e;
      });
      delete log.items[key];
      deleted++;
    } catch (e) {
      failed++;
      console.error(`✗ ${key}: ${e.message}`);
    }
  }
  writeFileSync(rollbackFile, JSON.stringify({ ...log, rolledBackAt: new Date().toISOString() }, null, 2));
  console.log(`Đã xoá ${deleted}, lỗi ${failed} (ảnh upload vẫn nằm trong volume media_uploads)`);
  process.exit(failed ? 1 : 0);
}

// Đọc sp hợp lệ (bỏ excluded) theo danh mục
const files = readdirSync(dataDir).filter((f) => f.endsWith('.json') && (!slugs || slugs.includes(f.replace('.json', ''))));
// Sp có tên lệch danh mục (Shopee gắn sai) → bỏ, danh sách duyệt tay ở scripts/data/shopee-title-excludes.json
const titleExcludes = JSON.parse(readFileSync(new URL('data/shopee-title-excludes.json', import.meta.url), 'utf8'));
const products = files.flatMap((f) => JSON.parse(readFileSync(new URL(f, dataDir), 'utf8')).products.filter((p) => !titleExcludes[p.key]).slice(0, limit));

// Key đã nhập ở mọi log trước → bỏ qua
const logs = readdirSync(root).filter((f) => /^import-.*\.json$/.test(f));
const imported = new Set(logs.flatMap((f) => Object.keys(JSON.parse(readFileSync(new URL(f, root), 'utf8')).items)));

if (dryRun) {
  const stats = { products: products.length, titleExcluded: Object.keys(titleExcludes).length, alreadyImported: 0, withVariants: 0, variants: 0, cutGroups: 0, withOriginalPrice: 0, defaultStock: 0, fallbackDescription: 0, errors: [] };
  for (const p of products) {
    if (imported.has(p.key)) stats.alreadyImported++;
    if (!shopOf(p.markethubCategory)) stats.errors.push(`${p.key}: không có shop cho ${p.markethubCategory}`);
    const dto = toCreateProduct(p, { categoryId: 'dry-run' });
    const errors = productDtoErrors({ ...dto, images: p.images.slice(0, 9) });
    if (errors.length) stats.errors.push(`${p.key}: ${errors.join(', ')}`);
    if (dto.variants) stats.withVariants++, (stats.variants += dto.variants.length);
    else if (p.stock == null) stats.defaultStock++;
    if (p.tierVariations.some((t) => t.options.length > 10)) stats.cutGroups++;
    if (dto.originalPrice) stats.withOriginalPrice++;
    if (!p.description?.trim()) stats.fallbackDescription++;
  }
  console.log(JSON.stringify(stats, null, 2));
  process.exit(stats.errors.length ? 1 : 0);
}

// Danh mục (ADMIN), thiếu → tạo theo tên
const admin = await login(process.env.ADMIN_EMAIL ?? 'admin@test.com', process.env.ADMIN_PASSWORD ?? PASSWORD);
const existing = await call('GET', '/categories');
const category = {};
for (const name of new Set(products.map((p) => p.markethubCategory))) {
  category[name] = existing.find((c) => c.name === name)?.id ?? (await call('POST', '/categories', admin, { name })).id;
}

const logFile = new URL(`import-${new Date().toISOString().slice(0, 10)}.json`, root);
const log = existsSync(logFile) ? JSON.parse(readFileSync(logFile, 'utf8')) : { api: process.env.API_URL ?? 'http://localhost:3000', items: {} };
const save = () => writeFileSync(logFile, JSON.stringify({ ...log, updatedAt: new Date().toISOString() }, null, 2));

let created = 0, skipped = 0, failed = 0;
const shopCache = {};
for (const p of products) {
  if (imported.has(p.key)) { skipped++; continue; }
  const [email, fullName] = shopOf(p.markethubCategory);
  try {
    if (!shopCache[email]) {
      const shop = await seller(email, fullName);
      shopCache[email] = { ...shop, names: await productNames(shop.id) };
    }
    const shop = shopCache[email];
    const dto = toCreateProduct(p, { categoryId: category[p.markethubCategory], name: uniqueName(p.title.replace(/\s+/g, ' ').trim().slice(0, 200), p.itemId, shop.names) });
    const errors = productDtoErrors(dto);
    if (errors.length) throw new Error(errors.join(', '));
    const product = await call('POST', '/products', shop.token, { ...dto, images: await uploadImages(p.images, shop.token) });
    shop.names.add(product.name);
    log.items[p.key] = { productId: product.id, seller: email, name: product.name, category: p.markethubCategory, createdAt: new Date().toISOString() };
    save();
    created++;
    console.log(`✓ [${fullName}] ${product.name} → ${product.id}`);
  } catch (e) {
    failed++;
    console.error(`✗ [${fullName}] ${p.key} ${p.title}: ${e.message}`);
  }
}
console.log(`\nTạo ${created}, bỏ qua ${skipped} (đã có trong log), lỗi ${failed}. Log: ${logFile.pathname}`);
process.exit(failed ? 1 : 0);
