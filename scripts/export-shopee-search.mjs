// Browser-assisted export only. The owner signs in and solves any challenge in a separate Chrome profile.
// Run: pnpm export:shopee:20 -- --cdp http://127.0.0.1:9222
// Detail of the 20 exported products: pnpm export:shopee:20 -- --detail
// Category pages (scripts/data/shopee-categories.json): pnpm export:shopee:categories -- --category thoi-trang-nam [--limit 3] | --all
import { chromium } from 'playwright-core';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { excludedReason, isAdCard, knownKeys, listingItems, mapProduct, mapSearchCard, shopItemKey, splitLimit, tagCategory } from './shopee-export-mapping.mjs';

const SEARCH = 'tai nghe bluetooth';
const LIMIT = 20;
const DEFAULT_OUTPUT = 'captures/shopee-tai-nghe-bluetooth-20.json';
const DETAIL_OUTPUT = 'captures/shopee-tai-nghe-bluetooth-20-detail.json';
const DETAIL_DELAY_MS = 4000;

function argumentsOf(argv) {
  const options = { cdp: 'http://127.0.0.1:9222', output: null, dom: false, detail: false, category: null, all: false, limit: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--cdp' || argv[i] === '--output') options[argv[i].slice(2)] = argv[++i];
    else if (argv[i] === '--dom') options.dom = true;
    else if (argv[i] === '--detail') options.detail = true;
    else if (argv[i] === '--category') options.category = argv[++i];
    else if (argv[i] === '--all') options.all = true;
    else if (argv[i] === '--limit') options.limit = Number(argv[++i]);
    else if (argv[i] === '--help') { console.log('Usage: pnpm export:shopee:20 -- [--dom | --detail | --category <slug[,slug]> | --all] [--limit N] [--cdp http://127.0.0.1:9222] [--output captures/file.json]'); process.exit(0); }
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  if (options.limit != null && !(Number.isInteger(options.limit) && options.limit > 0)) throw new Error('--limit must be a positive integer');
  if (options.category && options.all) throw new Error('Use --category or --all, not both');
  options.output ??= options.detail ? DETAIL_OUTPUT : DEFAULT_OUTPUT;
  if (!options.cdp || !options.output) throw new Error('Missing --cdp or --output value');
  return options;
}

function isChallenge(url, status) {
  return status === 403 || /(?:captcha|verify\/traffic|anti_crawler|anti_fraud)/i.test(url);
}

async function capturedJson(page, url, pattern) {
  const responsePromise = page.waitForResponse((response) => pattern.test(response.url()), { timeout: 30_000 });
  const navigation = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  if (navigation && isChallenge(navigation.url(), navigation.status())) throw new Error('CAPTCHA/403: chủ cần xử lý trong Chrome rồi chạy lại');
  let response;
  try { response = await responsePromise; }
  catch { throw new Error(`Không thấy response dữ liệu cho ${url}; kiểm tra đăng nhập/CAPTCHA trong Chrome`); }
  if (isChallenge(response.url(), response.status())) throw new Error('CAPTCHA/403: chủ cần xử lý trong Chrome rồi chạy lại');
  if (!response.ok()) throw new Error(`Shopee HTTP ${response.status()}`);
  const json = await response.json();
  if (json?.error === 90309999) throw new Error('CAPTCHA/403: Shopee từ chối phiên tìm kiếm (API 90309999); chủ cần xử lý trong Chrome rồi chạy lại');
  if (json?.error != null && json.error !== 0) throw new Error(`Shopee API error ${json.error}`);
  return json;
}

async function save(path, state) {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await rename(temp, path);
}

async function load(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function exportFromDom(context, state, output, seen) {
  const page = context.pages().find((candidate) => {
    try { const url = new URL(candidate.url()); return url.hostname === 'shopee.vn' && url.pathname === '/search' && url.searchParams.get('keyword')?.toLowerCase() === SEARCH; }
    catch { return false; }
  });
  if (!page) throw new Error('Không thấy tab tìm kiếm tai nghe bluetooth đang mở trong Chrome');
  if (isChallenge(page.url(), 200)) throw new Error('CAPTCHA/403: chủ cần xử lý trong Chrome');
  let cards = [];
  for (let step = 0; step < 8 && cards.length < LIMIT; step++) {
    cards = await page.locator('a[href*="-i."]').evaluateAll((anchors) => anchors.map((anchor) => ({
      href: anchor.getAttribute('href'), text: anchor.innerText,
      image: anchor.querySelector('img')?.getAttribute('src') ?? null,
    })));
    if (cards.length >= LIMIT) break;
    await page.evaluate(() => window.scrollBy(0, 1200));
    await page.waitForTimeout(500);
    if (isChallenge(page.url(), 200)) throw new Error('CAPTCHA/403: chủ cần xử lý trong Chrome');
  }
  for (const card of cards) {
    if (state.products.length >= LIMIT) break;
    try {
      const product = mapSearchCard(card);
      if (seen.has(product.key)) continue;
      state.products.push(product);
      seen.add(product.key);
      console.log(`${state.products.length}/${LIMIT}: ${product.title}`);
    } catch (error) {
      state.errors.push({ sourceUrl: card.href ?? null, message: error.message });
    }
    state.updatedAt = new Date().toISOString();
    await save(output, state);
  }
  console.log(`Xuất ${state.products.length}/${LIMIT}, lỗi ${state.errors.length}: ${output}`);
}

// Open each exported product page once, in order, with a pause; stop on the first challenge.
async function exportDetails(context, output) {
  const source = await load(resolve(DEFAULT_OUTPUT));
  if (!source || source.query !== SEARCH || !Array.isArray(source.products)) throw new Error(`Missing search export: ${DEFAULT_OUTPUT}`);
  const targets = source.products.slice(0, LIMIT);
  const state = (await load(output)) ?? { query: SEARCH, limit: LIMIT, sourceFile: DEFAULT_OUTPUT, generatedAt: new Date().toISOString(), products: [], errors: [] };
  const done = new Set(state.products.map((p) => p.key));
  const page = await context.newPage();
  try {
    for (const target of targets) {
      if (done.has(target.key)) continue;
      state.errors = state.errors.filter((e) => e.key !== target.key);
      try {
        const detail = await capturedJson(page, `https://shopee.vn/product/${target.shopId}/${target.itemId}`, /\/api\/v4\/pdp\/get_pc(?:\?|$)/);
        const product = mapProduct(detail, target);
        state.products.push(product);
        done.add(product.key);
        console.log(`${state.products.length}/${targets.length}: ${product.title}`);
      } catch (error) {
        state.errors.push({ key: target.key, sourceUrl: target.sourceUrl, message: error.message });
        if (/CAPTCHA\/403|Không thấy response dữ liệu/.test(error.message)) { state.stoppedAt = target.key; throw error; }
        console.error(`${target.key}: ${error.message}`);
      } finally {
        state.updatedAt = new Date().toISOString();
        await save(output, state);
      }
      await page.waitForTimeout(DETAIL_DELAY_MS + Math.floor(Math.random() * 2000));
    }
    delete state.stoppedAt;
    await save(output, state);
    console.log(`Chi tiết ${state.products.length}/${targets.length}, lỗi ${state.errors.length}: ${output}`);
  } finally { await page.close(); }
}

// ===== Category mode: Shopee category page cards → product details, one file pair per MarketHub category
const CATEGORY_CONFIG = 'scripts/data/shopee-categories.json';
const CATEGORY_DIR = 'captures/shopee';
const LEGACY_FILES = [DEFAULT_OUTPUT, DETAIL_OUTPUT];
const pause = (page, base, spread) => page.waitForTimeout(base + Math.floor(Math.random() * spread));

async function exportedFiles(skip) {
  const names = (await readdir(resolve(CATEGORY_DIR)).catch(() => [])).filter((name) => name.endsWith('.json')).map((name) => `${CATEGORY_DIR}/${name}`);
  const files = [];
  for (const file of [...LEGACY_FILES, ...names]) if (!skip.includes(file)) files.push({ file, state: await load(resolve(file)) });
  return files;
}

async function categoryCards(page, category, limit, factor) {
  const output = resolve(`${CATEGORY_DIR}/${category.slug}.json`);
  const state = (await load(output)) ?? { category: category.category, slug: category.slug, limit, generatedAt: new Date().toISOString(), products: [], duplicates: [], skipped: [], errors: [] };
  if (state.slug !== category.slug) throw new Error(`${output} belongs to another category`);
  state.limit = limit;
  const quotas = splitLimit(limit, category.shopeeCategories.length);
  const known = knownKeys(await exportedFiles([`${CATEGORY_DIR}/${category.slug}.json`, `${CATEGORY_DIR}/${category.slug}-detail.json`]));
  const seen = new Set([...state.products, ...state.duplicates, ...state.skipped].map((p) => p.key));
  let added = 0;
  for (const [index, shopee] of category.shopeeCategories.entries()) {
    // Spare cards (factor x quota) cover detail failures and filtered items
    const want = quotas[index] * factor;
    let taken = state.products.filter((p) => p.shopeeCatid === shopee.catid).length;
    // Deeper scroll, then next listing pages when page 1 runs short
    for (let pageNo = 0; pageNo < 3 && taken < want; pageNo++) {
      const url = pageNo ? `${shopee.url}?page=${pageNo}` : shopee.url;
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.waitForTimeout(5000);
      let cards = [];
      for (let step = 0; step < 20; step++) {
        if (isChallenge(page.url(), 200)) { state.stoppedAt = url; await save(output, state); throw new Error('CAPTCHA/403: chủ cần xử lý trong Chrome rồi chạy lại'); }
        cards = await page.locator('a[href*="-i."]').evaluateAll((anchors) => anchors.filter((a) => a.querySelector('img')).map((a) => ({
          href: a.getAttribute('href'), text: a.innerText, image: a.querySelector('img')?.getAttribute('src') ?? null,
        })));
        if (cards.length >= 60) break;
        await page.evaluate(() => window.scrollBy(0, 1200));
        await pause(page, 1000, 800);
      }
      if (!cards.length) {
        if (pageNo) break;
        state.stoppedAt = url; await save(output, state); throw new Error(`Không thấy sản phẩm ở ${url}; kiểm tra CAPTCHA/đăng nhập trong Chrome`);
      }
      for (const card of cards) {
        if (taken >= want) break;
        try {
          const product = mapSearchCard(card);
          if (seen.has(product.key)) continue;
          seen.add(product.key);
          if (isAdCard(card)) { state.skipped.push({ key: product.key, reason: 'ad' }); continue; }
          if (known.has(product.key)) { state.duplicates.push({ key: product.key, foundIn: known.get(product.key) }); continue; }
          state.products.push(tagCategory(product, category, shopee.catid));
          taken++; added++;
        } catch (error) { state.errors.push({ sourceUrl: card.href ?? null, message: error.message }); }
      }
      delete state.stoppedAt;
      state.updatedAt = new Date().toISOString();
      await save(output, state);
      console.log(`${category.slug} ${shopee.name} trang ${pageNo + 1}: ${taken}/${want} thẻ`);
      await pause(page, 4000, 2000);
    }
  }
  return { state, quotas, added };
}

async function categoryDetails(page, category, cards, quotas) {
  const output = resolve(`${CATEGORY_DIR}/${category.slug}-detail.json`);
  const state = (await load(output)) ?? { category: category.category, slug: category.slug, limit: cards.limit, sourceFile: `${CATEGORY_DIR}/${category.slug}.json`, generatedAt: new Date().toISOString(), products: [], excluded: [], errors: [] };
  state.limit = cards.limit;
  state.excluded = [...(state.excluded ?? []), ...(state.filtered ?? [])];
  delete state.filtered;
  // Re-check kept products against current filters; excluded keeps the full record + reason
  const kept = [];
  for (const product of state.products) {
    const reason = excludedReason(product, category);
    if (reason) state.excluded.push({ ...product, excludedReason: reason });
    else kept.push(product);
  }
  state.products = kept;
  await save(output, state);
  const tried = new Set([...state.products, ...state.excluded].map((p) => p.key));
  const catids = category.shopeeCategories.map((s) => s.catid);
  // Pass 1 fills each Shopee category quota, pass 2 tops up the total from any configured category
  const passes = [
    ...category.shopeeCategories.map((shopee, index) => ({ targets: cards.products.filter((p) => p.shopeeCatid === shopee.catid), full: () => state.products.filter((p) => p.shopeeCatid === shopee.catid).length >= quotas[index] })),
    { targets: cards.products.filter((p) => catids.includes(p.shopeeCatid)), full: () => false },
  ];
  for (const { targets, full } of passes) {
    for (const target of targets) {
      if (state.products.length >= cards.limit || full()) break;
      if (tried.has(target.key) || state.errors.some((e) => e.key === target.key && !e.retry)) continue;
      state.errors = state.errors.filter((e) => e.key !== target.key);
      try {
        const detail = await capturedJson(page, `https://shopee.vn/product/${target.shopId}/${target.itemId}`, /\/api\/v4\/pdp\/get_pc(?:\?|$)/);
        const product = tagCategory(mapProduct(detail, target), category, target.shopeeCatid);
        const reason = excludedReason(product, category);
        if (reason) { state.excluded.push({ ...product, excludedReason: reason }); console.log(`${category.slug} loại: ${product.title} (${reason})`); }
        else { state.products.push(product); console.log(`${category.slug} ${state.products.length}: ${product.title}`); }
        tried.add(product.key);
      } catch (error) {
        const blocked = /CAPTCHA\/403|Không thấy response dữ liệu/.test(error.message);
        state.errors.push({ key: target.key, sourceUrl: target.sourceUrl, message: error.message, retry: blocked });
        if (blocked) { state.stoppedAt = target.key; state.updatedAt = new Date().toISOString(); await save(output, state); throw error; }
        console.error(`${target.key}: ${error.message}`);
      }
      delete state.stoppedAt;
      state.updatedAt = new Date().toISOString();
      await save(output, state);
      await pause(page, DETAIL_DELAY_MS, 2000);
    }
  }
  console.log(`${category.slug}: hợp lệ ${state.products.length}/${cards.limit}, loại ${state.excluded.length}, lỗi ${state.errors.length} → ${output}`);
  return state.products.length;
}

async function exportCategories(context, options) {
  const config = JSON.parse(await readFile(resolve(CATEGORY_CONFIG), 'utf8'));
  const slugs = options.all ? null : options.category.split(',');
  const categories = slugs ? config.categories.filter((c) => slugs.includes(c.slug)) : config.categories;
  if (!categories.length || (slugs && categories.length !== slugs.length)) throw new Error(`Unknown category slug: ${options.category}`);
  const page = await context.newPage();
  try {
    for (const category of categories) {
      const limit = options.limit ?? category.limit ?? LIMIT;
      // Widen the spare card pool when filtering leaves the category short
      for (let factor = 2; factor <= 6; factor += 2) {
        const { state, quotas, added } = await categoryCards(page, category, limit, factor);
        if (factor > 2 && !added) break;
        if (await categoryDetails(page, category, { ...state, limit }, quotas) >= limit) break;
      }
      if (categories.length > 1) await pause(page, 15_000, 10_000);
    }
  } finally { await page.close(); }
}

async function main() {
  const options = argumentsOf(process.argv.slice(2));
  const output = resolve(options.output);
  if (options.category || options.all) {
    const browser = await chromium.connectOverCDP(options.cdp);
    try {
      const context = browser.contexts()[0];
      if (!context) throw new Error('Chrome CDP has no context');
      await exportCategories(context, options);
    } finally { await browser.close(); }
    return;
  }
  if (options.detail) {
    const browser = await chromium.connectOverCDP(options.cdp);
    try {
      const context = browser.contexts()[0];
      if (!context) throw new Error('Chrome CDP has no context');
      await exportDetails(context, output);
    } finally { await browser.close(); }
    return;
  }
  const previous = await load(output);
  if (previous && (previous.query !== SEARCH || previous.limit !== LIMIT || !Array.isArray(previous.products))) throw new Error('Output file belongs to a different export');
  const state = previous ?? { query: SEARCH, limit: LIMIT, generatedAt: new Date().toISOString(), products: [], errors: [] };
  const seen = new Set(state.products.map((p) => shopItemKey(p.shopId, p.itemId)));
  if (state.products.length >= LIMIT) { console.log(`Already complete: ${state.products.length} products; ${output}`); return; }
  const browser = await chromium.connectOverCDP(options.cdp);
  try {
    const context = browser.contexts()[0];
    if (!context) throw new Error('Chrome CDP has no context');
    if (options.dom) { await exportFromDom(context, state, output, seen); return; }
    const page = await context.newPage();
    try {
      const searchUrl = `https://shopee.vn/search?keyword=${encodeURIComponent(SEARCH)}`;
      const search = await capturedJson(page, searchUrl, /\/api\/v4\/search\/search_items(?:\?|$)/);
      const candidates = listingItems(search);
      if (!candidates.length) throw new Error('Search returned no products');
      const attempted = new Set();
      for (const candidate of candidates) {
        const key = shopItemKey(candidate.shopId, candidate.itemId);
        if (seen.has(key) || attempted.has(key)) continue;
        attempted.add(key);
        if (state.products.length >= LIMIT || attempted.size > LIMIT) break;
        try {
          const detail = await capturedJson(page, `https://shopee.vn/product/${candidate.shopId}/${candidate.itemId}`, /\/api\/v4\/pdp\/get_pc(?:\?|$)/);
          const product = mapProduct(detail, candidate);
          state.products.push(product);
          seen.add(key);
          console.log(`${state.products.length}/${LIMIT}: ${product.title}`);
        } catch (error) {
          if (/CAPTCHA\/403|Không thấy response dữ liệu/.test(error.message)) throw error;
          state.errors.push({ key, message: error.message });
          console.error(`${key}: ${error.message}`);
        }
        state.updatedAt = new Date().toISOString();
        await save(output, state);
        await page.waitForTimeout(1500);
      }
      console.log(`Xuất ${state.products.length}/${LIMIT}, lỗi ${state.errors.length}: ${output}`);
    } finally { await page.close(); }
  } finally { await browser.close(); }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
