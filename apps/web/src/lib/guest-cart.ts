// Giỏ khách chưa đăng nhập (10.12): cookie httpOnly `guest_cart` (≤ 30 dòng), đăng nhập → gộp vào giỏ tài khoản
import { cookies } from 'next/headers';
import { api } from './api';
import { getProduct } from './catalog';
import type { Cart } from './types';

export const GUEST_CART_COOKIE = 'guest_cart';
export const CART_MERGE_COOKIE = 'cart_merge';
export const GUEST_CART_LIMIT = 30;

// p = productId, v = variantId, q = số lượng, s = đã tick
export interface GuestItem { p: string; v?: string; q: number; s: boolean }
interface MergeResponse { added: { name: string }[]; skipped: { name: string; reason: string }[] }
// Lưu cookie (tiếng Việt bị mã hoá URL ~6 byte/ký tự) → chỉ số lượng + tối đa 5 item bị bỏ qua
export interface MergeResult { added: number; skipped: { name: string; reason: string }[]; moreSkipped: number }

const UUID = /^[0-9a-f-]{36}$/i;

// Cookie: "productId.variantId.qty.tick~..." (ký tự không bị mã hoá URL → 30 dòng ~2.5KB)
export async function readGuestCart(): Promise<GuestItem[]> {
  const value = (await cookies()).get(GUEST_CART_COOKIE)?.value ?? '';
  return value.split('~').flatMap((part) => {
    const [p, v, q, s] = part.split('.');
    const quantity = Number(q);
    return UUID.test(p) && (!v || UUID.test(v)) && Number.isInteger(quantity) && quantity > 0
      ? [{ p, ...(v && { v }), q: Math.min(quantity, 1000), s: s !== '0' }]
      : [];
  }).slice(0, GUEST_CART_LIMIT);
}

// Chỉ gọi trong Server Action (cookie chỉ ghi được ở đó); giỏ rỗng → xoá cookie
export async function writeGuestCart(items: GuestItem[]) {
  const store = await cookies();
  if (!items.length) return store.delete(GUEST_CART_COOKIE);
  store.set(GUEST_CART_COOKIE, items.map((item) => `${item.p}.${item.v ?? ''}.${item.q}.${item.s ? 1 : 0}`).join('~'), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}

// Cùng dạng GET /cart: product / variant hiện tại, null nếu đã xoá
export async function guestCartView(): Promise<Cart> {
  const items = await readGuestCart();
  const products = new Map(await Promise.all([...new Set(items.map((item) => item.p))].map(async (id) => [id, await getProduct(id)] as const)));
  return {
    items: items.map((item) => {
      const product = products.get(item.p) ?? null;
      return {
        productId: item.p,
        variantId: item.v ?? null,
        quantity: item.q,
        selected: item.s,
        product,
        variant: item.v ? (product?.variants?.find((v) => v.id === item.v) ?? null) : null,
      };
    }),
  };
}

// Sau đăng nhập: gửi giỏ khách lên POST /cart/merge; thành công → xoá cookie + lưu kết quả 10 phút để /cart, /checkout báo
// Lỗi → giữ nguyên cookie (không mất dữ liệu), không chặn đăng nhập
export async function mergeGuestCart(token: string) {
  const items = await readGuestCart();
  if (!items.length) return;
  try {
    const result = await api<MergeResponse>('/cart/merge', {
      method: 'POST',
      token,
      body: JSON.stringify({ items: items.map((item) => ({ productId: item.p, variantId: item.v, quantity: item.q })) }),
    });
    const store = await cookies();
    store.delete(GUEST_CART_COOKIE);
    const short = (text: string) => (text.length > 40 ? `${text.slice(0, 38)}…` : text);
    store.set(CART_MERGE_COOKIE, JSON.stringify({
      added: result.added.length,
      skipped: result.skipped.slice(0, 5).map(({ name, reason }) => ({ name: short(name), reason })),
      moreSkipped: Math.max(result.skipped.length - 5, 0),
    }), { sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 600 });
  } catch (error) {
    console.error('Merge guest cart failed', error);
  }
}

export async function readMergeResult(): Promise<MergeResult | null> {
  try {
    const value = (await cookies()).get(CART_MERGE_COOKIE)?.value;
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}
