const PRICE_SCALE = 100_000;
const AD_LABEL = /^(?:ad|ads|tài trợ|quảng cáo|sponsored)$/i;

export function shopItemKey(shopId, itemId) {
  if (!/^\d+$/.test(String(shopId)) || !/^\d+$/.test(String(itemId))) throw new Error('Invalid Shopee shop/item ID');
  return `${shopId}:${itemId}`;
}

export function listingItems(payload) {
  const rows = payload?.data?.items ?? payload?.items ?? [];
  if (!Array.isArray(rows)) throw new Error('Search response has no item list');
  return rows.map((row) => row?.item_basic ?? row).filter((row) => row?.shopid != null && row?.itemid != null)
    .map((row) => ({ shopId: String(row.shopid), itemId: String(row.itemid), title: row.name ?? null }));
}

function priceOf(value) {
  if (value == null) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric / PRICE_SCALE : null;
}

function imageUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  if (/^https:\/\//.test(value)) return value;
  if (!/^[a-zA-Z0-9_/-]+$/.test(value)) return null;
  return `https://down-vn.img.susercontent.com/file/${value}`;
}

function intOrNull(value) {
  return Number.isInteger(value) && value >= 0 ? value : null;
}

export function mapProduct(payload, expected) {
  const data = payload?.data ?? payload;
  const item = data?.item ?? data?.product?.item ?? data?.product ?? null;
  if (!item || typeof item !== 'object') throw new Error('Product detail missing item');
  const shopId = String(item.shop_id ?? item.shopid ?? expected.shopId);
  const itemId = String(item.item_id ?? item.itemid ?? expected.itemId);
  const key = shopItemKey(shopId, itemId);
  if (key !== shopItemKey(expected.shopId, expected.itemId)) throw new Error(`Detail ID mismatch: ${key}`);

  const title = item.title ?? item.name ?? expected.title;
  const description = item.description ?? data?.product_description?.paragraph_list?.map((p) => p?.text).filter(Boolean).join('\n') ?? null;
  const tiers = (Array.isArray(item.tier_variations) ? item.tier_variations : []).map((tier) => ({
    name: tier?.name ?? null,
    options: Array.isArray(tier?.options) ? tier.options : [],
    images: Array.isArray(tier?.images) ? tier.images.map(imageUrl) : [],
  }));
  const rawModels = item.models ?? data?.models ?? [];
  const models = (Array.isArray(rawModels) ? rawModels : []).map((model) => {
    const tierIndex = model.tier_index ?? model.extinfo?.tier_index ?? null;
    return {
      modelId: model.model_id ?? model.modelid ?? null,
      name: model.name ?? null,
      tierIndex,
      options: Array.isArray(tierIndex) ? tierIndex.map((index, tier) => tiers[tier]?.options[index] ?? null) : [],
      image: Array.isArray(tierIndex) ? tiers[0]?.images[tierIndex[0]] ?? null : null,
      priceVnd: priceOf(model.price ?? model.price_info?.current_price),
      originalPriceVnd: priceOf(model.price_before_discount ?? model.price_info?.original_price),
      stock: intOrNull(model.stock) ?? intOrNull(model.normal_stock),
      inStock: typeof model.has_stock === 'boolean' ? model.has_stock : null,
      sku: model.sku || null,
    };
  });
  const imageIds = data?.product_images?.images ?? item.images ?? [];
  const images = [...new Set((Array.isArray(imageIds) ? imageIds : []).map((entry) => imageUrl(typeof entry === 'string' ? entry : entry?.image_id ?? entry?.image_url)).filter(Boolean))];
  const categories = item.categories ?? data?.categories ?? [];
  const normalized = {
    source: 'shopee.vn', sourceType: 'product-detail', key, shopId, itemId,
    sourceUrl: `https://shopee.vn/product/${shopId}/${itemId}`,
    title: typeof title === 'string' ? title.trim() : null,
    description: typeof description === 'string' && description.trim() ? description : null,
    brand: item.brand || item.brand_name || null,
    categories: Array.isArray(categories) ? categories.map((c) => typeof c === 'string' ? c : c?.display_name ?? c?.name).filter(Boolean) : [],
    categoryIds: Array.isArray(categories) ? categories.map((c) => c?.catid).filter(Number.isInteger) : [],
    priceVnd: priceOf(item.price_min ?? item.price),
    priceMaxVnd: priceOf(item.price_max),
    originalPriceVnd: priceOf(item.price_min_before_discount ?? item.price_before_discount),
    stock: intOrNull(item.stock) ?? intOrNull(item.normal_stock) ?? (/^\d+$/.test(String(item.stock_display ?? '')) ? Number(item.stock_display) : null),
    stockDisplay: item.stock_display ?? null,
    images, tierVariations: tiers.map(({ name, options }) => ({ name, options })), models,
    sourceRaw: {
      price: item.price ?? null, priceMin: item.price_min ?? null, priceMax: item.price_max ?? null,
      priceBeforeDiscount: item.price_before_discount ?? null,
      stock: item.stock ?? null, normalStock: item.normal_stock ?? null, isHideStock: item.is_hide_stock ?? null,
      imageIds: Array.isArray(imageIds) ? imageIds : [],
    },
  };
  validateProduct(normalized);
  return normalized;
}

export function validateProduct(product) {
  if (!product.title || product.title.length > 200) throw new Error('Missing or oversized title');
  if (!product.priceVnd && !product.models.some((m) => m.priceVnd)) throw new Error('Missing positive price');
  if (!product.images.length) throw new Error('Missing product images');
  if (product.models.some((m) => m.priceVnd != null && m.priceVnd <= 0)) throw new Error('Invalid model price');
  return product;
}

export function mapSearchCard(card) {
  const match = String(card.href ?? '').match(/-i\.(\d+)\.(\d+)(?:\?|$)/);
  if (!match) throw new Error('Search card has no Shopee IDs');
  const [, shopId, itemId] = match;
  const lines = String(card.text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
  const title = lines.find((line) => !/^[-+]?\d+%$/.test(line) && !AD_LABEL.test(line)) ?? null;
  const priceText = String(card.text ?? '').match(/(?:^|\n)(\d[\d.]*)\s*\n\s*₫/u)?.[1] ?? null;
  const priceVnd = priceText ? Number(priceText.replaceAll('.', '')) : null;
  const image = imageUrl(card.image);
  const product = {
    source: 'shopee.vn', sourceType: 'search-card', key: shopItemKey(shopId, itemId), shopId, itemId,
    sourceUrl: new URL(card.href, 'https://shopee.vn').href,
    title, description: null, brand: null, categories: [], priceVnd, originalPriceVnd: null,
    stock: null, images: image ? [image] : [], models: [],
    sourceRaw: { priceText, image: card.image ?? null, cardText: card.text ?? null },
  };
  return validateProduct(product);
}

// Category export helpers
export function isAdCard(card) {
  return String(card.text ?? '').split('\n').some((line) => AD_LABEL.test(line.trim()));
}

export function splitLimit(limit, parts) {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(parts) || parts < 1) throw new Error('Invalid limit split');
  return Array.from({ length: parts }, (_, i) => Math.floor(limit / parts) + (i < limit % parts ? 1 : 0));
}

export function tagCategory(product, category, shopeeCatid) {
  return { ...product, markethubCategory: category.category, categorySlug: category.slug, shopeeCatid };
}

// Keys already exported elsewhere: Map key → file
export function knownKeys(files) {
  const known = new Map();
  for (const { file, state } of files) for (const p of state?.products ?? []) if (p?.key && !known.has(p.key)) known.set(p.key, file);
  return known;
}

// get_pc categories use internal catids (100xxx), not the 110xxxxx ids of category pages → match by name
export function excludedReason(product, category) {
  const pattern = category.excludeCategoryPattern && new RegExp(category.excludeCategoryPattern, 'iu');
  const hit = pattern && product.categories?.find((name) => pattern.test(name));
  if (hit) return `category ${hit}`;
  if (category.excludeTitlePattern && new RegExp(category.excludeTitlePattern, 'iu').test(product.title ?? '')) return 'title pattern';
  // Shopee category grids mix in items of other trees → keep only the expected top-level category
  const top = product.categories?.[0]?.normalize('NFC');
  if (category.expectCategoryPattern && !(top && new RegExp(category.expectCategoryPattern.normalize('NFC'), 'iu').test(top))) return `top category ${top ?? 'unknown'}`;
  return null;
}

// Import detail → CreateProductDto của MarketHub (không gồm ảnh, upload riêng)
const MAX_PRICE = 9_999_999_999.99;
const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function toCreateProduct(product, { categoryId, name } = {}) {
  const brand = clean(product.brand, 100);
  const description = `${product.description?.trim() || clean(product.title, 200)}${brand ? `\n\nThương hiệu: ${brand}` : ''}`;
  const dto = { name: name ?? clean(product.title, 200), description, ...(categoryId && { categoryId }) };
  const withOriginal = (price, original) => ({ price, ...(original > price && { originalPrice: original }) });

  // Nhóm phân loại: bỏ lựa chọn rỗng / trùng, ≤10 lựa chọn (ưu tiên còn hàng), bỏ nhóm < 2 lựa chọn, ≤2 nhóm
  const groups = (product.tierVariations ?? []).map((tier, t) => {
    const seen = new Map();
    tier.options.forEach((option, index) => {
      const label = clean(option, 50);
      if (label && !seen.has(label)) seen.set(label, index);
    });
    const options = [...seen].map(([label, index]) => ({ label, index, inStock: product.models.some((m) => m.tierIndex?.[t] === index && m.inStock !== false) }));
    const kept = new Set([...options.filter((o) => o.inStock), ...options.filter((o) => !o.inStock)].slice(0, 10));
    return { t, name: clean(tier.name, 50), options: options.filter((o) => kept.has(o)) };
  }).filter((g) => g.name && g.options.length > 1).slice(0, 2);

  if (!groups.length) {
    const prices = product.models.map((m) => m.priceVnd).filter((p) => p > 0);
    const price = product.priceVnd || Math.min(...prices);
    const allOut = product.models.length > 0 && product.models.every((m) => m.inStock === false);
    return { ...dto, ...withOriginal(price, product.originalPriceVnd), stock: product.stock ?? (allOut ? 0 : 50) };
  }

  // Biến thể = tổ hợp chéo, giá / tồn kho theo model khớp tierIndex (thiếu model → giá sp, kho 0)
  const [first, second] = groups;
  const variants = first.options.flatMap((one, i) => (second?.options ?? [undefined]).map((two, j) => {
    const model = product.models.find((m) => m.tierIndex?.[first.t] === one.index && (!two || m.tierIndex?.[second.t] === two.index));
    const price = model?.priceVnd > 0 ? model.priceVnd : product.priceVnd;
    const stock = !model || model.inStock === false ? 0 : (model.stock ?? 20);
    return { option1: one.label, ...(two && { option2: two.label }), sku: `SPD-${product.itemId}-${i}-${j}`, ...withOriginal(price, model?.originalPriceVnd), stock };
  }));
  const cheapest = variants.reduce((min, v) => (v.price < min.price ? v : min));
  return {
    ...dto, price: cheapest.price, ...(cheapest.originalPrice && { originalPrice: cheapest.originalPrice }),
    variantGroups: groups.map((g) => ({ name: g.name, options: g.options.map((o) => o.label) })), variants,
  };
}

// Kiểm theo giới hạn CreateProductDto + validateVariants của product-service → danh sách lỗi
export function productDtoErrors(dto) {
  const errors = [];
  const price = (v, label) => {
    if (!(v > 0) || v > MAX_PRICE || Math.round(v * 100) !== v * 100) errors.push(`${label} price ${v}`);
  };
  if (!dto.name?.trim() || dto.name.length > 200) errors.push('name');
  price(dto.price, 'product');
  if (dto.originalPrice != null && !(dto.originalPrice > dto.price)) errors.push('originalPrice');
  if (dto.images && (dto.images.length > 9 || new Set(dto.images).size !== dto.images.length)) errors.push('images');
  const { variantGroups: groups, variants } = dto;
  if (!groups && !variants) {
    if (!Number.isInteger(dto.stock) || dto.stock < 0) errors.push('stock');
    return errors;
  }
  if (!groups?.length || groups.length > 2 || !variants?.length || variants.length > 100) return [...errors, 'variant count'];
  for (const g of groups) {
    if (!g.name || g.name.length > 50 || !g.options.length || g.options.length > 10 || g.options.some((o) => !o || o.length > 50) || new Set(g.options).size !== g.options.length)
      errors.push(`group ${g.name}`);
  }
  const combos = groups[0].options.flatMap((one) => (groups[1]?.options ?? [undefined]).map((two) => `${one}\0${two ?? ''}`));
  const supplied = variants.map((v) => `${v.option1}\0${v.option2 ?? ''}`);
  if (supplied.length !== combos.length || new Set(supplied).size !== supplied.length || combos.some((k) => !supplied.includes(k))) errors.push('combinations');
  if (new Set(variants.map((v) => v.sku)).size !== variants.length || variants.some((v) => !v.sku || v.sku.length > 100)) errors.push('sku');
  for (const v of variants) {
    price(v.price, `variant ${v.sku}`);
    if (v.originalPrice != null && !(v.originalPrice > v.price)) errors.push(`variant ${v.sku} originalPrice`);
    if (!Number.isInteger(v.stock) || v.stock < 0) errors.push(`variant ${v.sku} stock`);
  }
  return errors;
}

// Trùng tên trong cùng shop → thêm hậu tố ngắn theo itemId
export function uniqueName(name, itemId, taken) {
  if (!taken.has(name)) return name;
  const suffix = ` #${String(itemId).slice(-5)}`;
  return name.slice(0, 200 - suffix.length) + suffix;
}
