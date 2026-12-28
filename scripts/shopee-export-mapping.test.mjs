import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { excludedReason, isAdCard, knownKeys, listingItems, mapProduct, mapSearchCard, productDtoErrors, shopItemKey, splitLimit, tagCategory, toCreateProduct, uniqueName } from './shopee-export-mapping.mjs';

test('search entries keep source IDs for dedupe', () => {
  assert.deepEqual(listingItems({ data: { items: [{ item_basic: { shopid: 12, itemid: 34, name: 'Tai nghe' } }] } }),
    [{ shopId: '12', itemId: '34', title: 'Tai nghe' }]);
  assert.equal(shopItemKey('12', '34'), '12:34');
});

test('detail maps get_pc price scale, gallery, tiers and hidden stock', () => {
  const product = mapProduct({ data: {
    item: { shop_id: 12, item_id: 34, title: ' Tai nghe Bluetooth ', description: 'Âm thanh', brand: 'sony', stock: null, stock_display: 'IN STOCK',
      price_min: 19900000000, price_max: 21900000000, price_min_before_discount: 24900000000, categories: [{ display_name: 'Âm thanh' }],
      tier_variations: [{ name: 'Màu', options: ['Đen', 'Trắng'], images: ['vn-black', 'vn-white'] }],
      models: [{ model_id: 44, name: 'Trắng', price: 21900000000, price_before_discount: 0, stock: 3, has_stock: true, extinfo: { tier_index: [1] } },
        { model_id: 45, name: 'Đen', price: 19900000000, stock: null, normal_stock: null, has_stock: false, extinfo: { tier_index: [0] } }] },
    product_images: { images: ['vn-abc', 'vn-def', 'vn-abc'] },
  } }, { shopId: '12', itemId: '34' });
  assert.equal(product.title, 'Tai nghe Bluetooth');
  assert.equal(product.priceVnd, 199000);
  assert.equal(product.priceMaxVnd, 219000);
  assert.equal(product.originalPriceVnd, 249000);
  assert.equal(product.stock, null);
  assert.equal(product.stockDisplay, 'IN STOCK');
  assert.deepEqual(product.images, ['https://down-vn.img.susercontent.com/file/vn-abc', 'https://down-vn.img.susercontent.com/file/vn-def']);
  assert.deepEqual(product.tierVariations, [{ name: 'Màu', options: ['Đen', 'Trắng'] }]);
  assert.deepEqual(product.models[0].options, ['Trắng']);
  assert.equal(product.models[0].image, 'https://down-vn.img.susercontent.com/file/vn-white');
  assert.equal(product.models[0].stock, 3);
  assert.equal(product.models[0].originalPriceVnd, null);
  assert.equal(product.models[1].stock, null);
  assert.equal(product.models[1].inStock, false);
  assert.deepEqual(product.categoryIds, []);
  assert.equal(mapProduct({ data: { item: { shop_id: 12, item_id: 34, title: 'x', price: 100000, stock_display: '62', images: ['abc'] } } }, { shopId: '12', itemId: '34' }).stock, 62);
});

test('detail rejects wrong product and missing price', () => {
  const base = { data: { item: { shop_id: 12, item_id: 34, title: 'Tai nghe', images: ['abc'] } } };
  assert.throws(() => mapProduct(base, { shopId: '12', itemId: '35' }), /mismatch/);
  assert.throws(() => mapProduct(base, { shopId: '12', itemId: '34' }), /price/);
});

test('search card maps visible price, cover image and source IDs', () => {
  const product = mapSearchCard({ href: '/Tai-Nghe-i.12.34?image_ids=abc', text: '-11%\nTai nghe Bluetooth\n720.000\n₫\n1k+ sold', image: 'https://down-vn.img.susercontent.com/file/abc' });
  assert.equal(product.key, '12:34');
  assert.equal(product.title, 'Tai nghe Bluetooth');
  assert.equal(product.priceVnd, 720000);
  assert.equal(product.images.length, 1);
  assert.equal(product.sourceType, 'search-card');
  assert.equal(product.stock, null);
});

test('search card skips ad labels before the title', () => {
  for (const label of ['Ad', 'Tài trợ', 'Quảng cáo']) {
    const product = mapSearchCard({ href: '/x-i.12.34', text: `${label}
Tai nghe Sony WF-C510
1.112.000
₫
-34%`, image: 'vn-abc' });
    assert.equal(product.title, 'Tai nghe Sony WF-C510');
    assert.equal(product.priceVnd, 1112000);
  }
});

test('category limit splits evenly across Shopee categories', () => {
  assert.deepEqual(splitLimit(20, 2), [10, 10]);
  assert.deepEqual(splitLimit(3, 2), [2, 1]);
  assert.deepEqual(splitLimit(3, 1), [3]);
  assert.throws(() => splitLimit(0, 2), /Invalid/);
});

test('category tag, ad detection and cross-file dedupe', () => {
  const category = { category: 'Thời trang nam', slug: 'thoi-trang-nam' };
  const product = tagCategory({ key: '12:34', title: 'Áo' }, category, 11035567);
  assert.deepEqual([product.markethubCategory, product.categorySlug, product.shopeeCatid], ['Thời trang nam', 'thoi-trang-nam', 11035567]);
  assert.equal(isAdCard({ text: 'Ad\nÁo thun\n99.000\n₫' }), true);
  assert.equal(isAdCard({ text: '-30%\nÁo thun Adidas\n99.000\n₫' }), false);
  const known = knownKeys([{ file: 'a.json', state: { products: [{ key: '12:34' }] } }, { file: 'b.json', state: { products: [{ key: '12:34' }, { key: '56:78' }] } }, { file: 'c.json', state: null }]);
  assert.equal(known.get('12:34'), 'a.json');
  assert.equal(known.get('56:78'), 'b.json');
});

test('grocery filter uses detail category names and title pattern from config', () => {
  const grocery = JSON.parse(readFileSync(new URL('./data/shopee-categories.json', import.meta.url), 'utf8')).categories.find((c) => c.slug === 'bach-hoa');
  assert.equal(excludedReason({ title: 'Thịt bò Úc', categories: ['Bách Hóa Online', 'Thực phẩm tươi sống và đông lạnh'] }, grocery), 'category Thực phẩm tươi sống và đông lạnh');
  assert.equal(excludedReason({ title: 'Vang đỏ', categories: ['Bách Hóa Online', 'Đồ uống có cồn'] }, grocery), 'category Đồ uống có cồn');
  assert.equal(excludedReason({ title: 'Thùng bia Tiger 24 lon', categories: ['Bách Hóa Online'] }, grocery), 'title pattern');
  assert.equal(excludedReason({ title: 'Bánh quy bơ', categories: ['Thực phẩm và đồ uống', 'Bánh kẹo'] }, grocery), null);
  assert.equal(excludedReason({ title: 'Bia hơi', categories: [] }, {}), null);
});

test('expectCategoryPattern keeps only the expected top-level category', () => {
  const categories = JSON.parse(readFileSync(new URL('./data/shopee-categories.json', import.meta.url), 'utf8')).categories;
  assert.ok(categories.every((c) => c.expectCategoryPattern));
  const bySlug = (slug) => categories.find((c) => c.slug === slug);
  const laptop = bySlug('may-tinh-laptop');
  assert.deepEqual(laptop.shopeeCategories.map((s) => s.catid), [11036000, 11036015, 11035975]);
  assert.equal(excludedReason({ title: 'Tai nghe', categories: ['Thiết Bị Âm Thanh', 'Tai nghe'] }, laptop), 'top category Thiết Bị Âm Thanh');
  assert.equal(excludedReason({ title: 'Chuột', categories: ['Máy tính & Laptop', 'Chuột'] }, laptop), null);
  assert.equal(excludedReason({ title: 'Không rõ', categories: [] }, laptop), 'top category unknown');
  // NFD input still matches the NFC pattern
  assert.equal(excludedReason({ title: 'Kem', categories: ['Sắc Đẹp'.normalize('NFD')] }, bySlug('sac-dep')), null);
  assert.equal(excludedReason({ title: 'Ốp lưng', categories: ['Điện Thoại & Phụ Kiện'] }, bySlug('dien-gia-dung')), 'top category Điện Thoại & Phụ Kiện');
  assert.equal(excludedReason({ title: 'Vali', categories: ['Du lịch & Hành lý'] }, bySlug('the-thao-da-ngoai')), null);
  assert.equal(excludedReason({ title: 'Tất nữ', categories: ['Thời Trang Nữ'] }, bySlug('phu-kien')), 'top category Thời Trang Nữ');
});

const detail = (over = {}) => ({
  key: '1:99', shopId: '1', itemId: '99', title: '  Áo  khoác nam ', description: null, brand: 'NMC', priceVnd: 100000, originalPriceVnd: 150000, stock: null,
  images: ['https://a/1'], tierVariations: [], models: [], markethubCategory: 'Thời trang nam', ...over,
});

test('import detail without variants: fallback description, default stock, original price only when higher', () => {
  const dto = toCreateProduct(detail(), { categoryId: 'c1' });
  assert.deepEqual(dto, { name: 'Áo khoác nam', description: 'Áo khoác nam\n\nThương hiệu: NMC', categoryId: 'c1', price: 100000, originalPrice: 150000, stock: 50 });
  assert.equal(toCreateProduct(detail({ originalPriceVnd: 100000, description: 'Ấm', brand: '' })).originalPrice, undefined);
  assert.equal(toCreateProduct(detail({ description: 'Ấm', brand: '' })).description, 'Ấm');
  assert.deepEqual(productDtoErrors(dto), []);
});

test('import detail variants: per-model price, out of stock = 0, missing combo, cut to 10 in-stock first', () => {
  const options = Array.from({ length: 12 }, (_, i) => `M${i}`);
  const models = [
    ...options.map((o, i) => ({ tierIndex: [i, 0], priceVnd: 100000 + i * 1000, originalPriceVnd: 200000, stock: null, inStock: i >= 2 })),
    ...options.slice(2, 11).map((o, i) => ({ tierIndex: [i + 2, 1], priceVnd: 90000, originalPriceVnd: 90000, stock: 3, inStock: true })),
    { tierIndex: [2, 2], priceVnd: 1, inStock: true },
  ];
  const dto = toCreateProduct(detail({ tierVariations: [{ name: 'Màu', options }, { name: 'Size', options: ['S', ' L ', ''] }], models }));
  assert.deepEqual(dto.variantGroups, [{ name: 'Màu', options: ['M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11'] }, { name: 'Size', options: ['S', 'L'] }]);
  assert.equal(dto.variants.length, 20);
  const find = (o1, o2) => dto.variants.find((v) => v.option1 === o1 && v.option2 === o2);
  assert.deepEqual(find('M2', 'S'), { option1: 'M2', option2: 'S', sku: 'SPD-99-0-0', price: 102000, originalPrice: 200000, stock: 20 });
  assert.deepEqual(find('M3', 'L'), { option1: 'M3', option2: 'L', sku: 'SPD-99-1-1', price: 90000, stock: 3 });
  assert.deepEqual(find('M11', 'L'), { option1: 'M11', option2: 'L', sku: 'SPD-99-9-1', price: 100000, stock: 0 });
  assert.equal(dto.price, 90000);
  assert.equal(dto.originalPrice, undefined);
  assert.deepEqual(productDtoErrors(dto), []);
});

test('import detail: missing model gets product price and stock 0, one-option groups dropped, dto errors detected', () => {
  const dto = toCreateProduct(detail({ tierVariations: [{ name: 'Loại', options: ['A', 'B'] }, { name: 'Bản', options: ['Chuẩn'] }], models: [{ tierIndex: [0, 0], priceVnd: 120000, inStock: true }] }));
  assert.deepEqual(dto.variantGroups, [{ name: 'Loại', options: ['A', 'B'] }]);
  assert.deepEqual(dto.variants[1], { option1: 'B', sku: 'SPD-99-1-0', price: 100000, stock: 0 });
  assert.deepEqual(productDtoErrors({ ...dto, variants: dto.variants.slice(0, 1) }), ['combinations']);
  assert.ok(productDtoErrors({ name: 'x', price: 0, stock: -1 }).length === 2);
  assert.equal(uniqueName('Áo', '123456789', new Set(['Áo'])), 'Áo #56789');
  assert.equal(uniqueName('Áo', '1', new Set()), 'Áo');
});
