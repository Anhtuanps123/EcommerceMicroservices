import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Store } from 'lucide-react';
import { getCart, itemKey, itemPrice, splitCart } from '@/lib/cart';
import { getProduct, getUsers, idParam, textParam } from '@/lib/catalog';
import { api, query } from '@/lib/api';
import { formatPrice, shopName, variantLabel } from '@/lib/format';
import { ProductImage } from '@/components/product-card';
import { Breadcrumb } from '@/components/ui';
import { PlaceOrder } from './place-order';
import { authed } from '@/lib/session';
import type { Address, AvailableVoucher, CartItem } from '@/lib/types';
import { VoucherPicker } from './voucher-picker';

export const metadata: Metadata = { title: 'Xác nhận đặt hàng — MarketHub' };

export default function CheckoutPage({ searchParams }: PageProps<'/checkout'>) {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Giỏ hàng', href: '/cart' }, { label: 'Xác nhận đặt hàng' }]} />
      <h1 className="text-h1">Xác nhận đặt hàng</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
        <Summary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// Mua ngay (?buy=&variant=&qty=): 1 sp giá/kho hiện tại, giỏ giữ nguyên; sp/phân loại không hợp lệ → về trang sp
async function buyNowItems(params: Record<string, string | string[] | undefined>) {
  const productId = idParam(params.buy)!;
  const variantId = idParam(params.variant);
  const quantity = Math.max(1, Math.floor(Number(params.qty) || 1));
  const product = await getProduct(productId);
  const variant = variantId ? (product?.variants?.find((v) => v.id === variantId) ?? null) : null;
  if (!product || !!product.variants?.length !== !!variant) redirect(product ? `/products/${productId}` : '/');
  const item: CartItem = { productId, variantId: variant?.id ?? null, quantity, selected: true, product, variant };
  return { items: [item], buyNow: { productId, variantId: variant?.id, quantity }, next: `/checkout?${new URLSearchParams(params as Record<string, string>)}` };
}

async function Summary({ searchParams }: Pick<PageProps<'/checkout'>, 'searchParams'>) {
  const params = await searchParams;
  const { items, buyNow, next } = idParam(params.buy)
    ? await buyNowItems(params)
    : { items: (await getCart('/checkout')).items.filter((item) => item.selected), buyNow: undefined, next: '/checkout' };
  const { groups, unavailable, subtotal, shippingFee, total, freeShippingCount } = splitCart(items);
  // Chưa tick item / item đã tick không bán được → quay lại giỏ xử lý
  if (!groups.length || unavailable.length) redirect('/cart');
  const sellers = await getUsers(groups.map((group) => group.sellerId));
  const [addresses, ...available] = await authed(next, (token) =>
    Promise.all([
      api<Address[]>('/auth/addresses', { token, cache: 'no-store' }),
      ...groups.map((group) =>
        api<AvailableVoucher[]>(`/vouchers/available${query({ sellerId: group.sellerId, subtotal: group.subtotal, shippingFee: group.shippingFee })}`, { token, cache: 'no-store' }),
      ),
    ] as const),
  ) as [Address[], ...AvailableVoucher[][]];

  // Voucher đã chọn (?v=sellerId:CODE,...): chỉ giữ mã hợp lệ; voucher MarketHub chỉ dùng cho 1 đơn
  const picked = new Map((textParam(params.v) || '').split(',').map((pair) => pair.split(':') as [string, string]));
  const used = new Set<string>();
  const applied = groups.map((group, i) => {
    const voucher = available[i].find((v) => v.code === picked.get(group.sellerId));
    if (!voucher || voucher.error || used.has(voucher.code)) return { list: available[i], voucher: undefined, code: voucher?.code };
    used.add(voucher.code);
    return { list: available[i], voucher, code: voucher.code };
  });
  const discount = applied.reduce((n, a) => n + (a.voucher ? a.voucher.discount + a.voucher.shippingDiscount : 0), 0);
  const vouchers = groups.flatMap((group, i) => (applied[i].voucher ? [{ sellerId: group.sellerId, code: applied[i].voucher!.code }] : []));

  return (
    <PlaceOrder
      total={formatPrice(total - discount)}
      addresses={addresses}
      buyNow={buyNow}
      vouchers={vouchers}
      summary={`${groups.length} đơn · ${items.reduce((count, item) => count + item.quantity, 0)} sản phẩm`}
      breakdown={`Tạm tính ${formatPrice(subtotal)} · Phí vận chuyển ${formatPrice(shippingFee)}${freeShippingCount ? ` (${freeShippingCount} đơn miễn phí)` : ''}${discount ? ` · Voucher -${formatPrice(discount)}` : ''}`}
    >
      {groups.map((group, index) => (
        <section key={group.sellerId} className="rounded-md bg-surface">
          <div className="flex items-center gap-2 px-4 py-4 font-medium md:px-6">
            <Store className="size-5" />
            <span className="flex-1">{shopName(sellers.get(group.sellerId), group.sellerId)}</span>
            <span className="text-caption font-normal text-fg-muted">
              Đơn {index + 1}/{groups.length}
            </span>
          </div>
          {group.items.map((item) => {
            const { product, quantity, variant } = item;
            return (
            // < lg: thumb + (tên / hàng "đơn giá ×SL … thành tiền"); ≥ lg: `lg:contents` → 5 cột
            <div
              key={itemKey(item)}
              className="flex gap-3 border-t border-border px-4 py-3 md:px-6 lg:grid lg:grid-cols-[56px_1fr_140px_100px_140px] lg:items-center lg:gap-4"
            >
              <ProductImage product={product} className="size-14 shrink-0" iconClassName="size-6" />
              <div className="flex min-w-0 flex-1 flex-col gap-1 lg:contents">
                <span className="min-w-0">
                  <span className="line-clamp-2">{product.name}</span>
                  {variant && <span className="text-caption text-fg-muted">Phân loại: {variantLabel(variant)}</span>}
                </span>
                <div className="flex items-center gap-2 lg:contents">
                  <span className="text-fg-secondary lg:text-right">{formatPrice(itemPrice(item))}</span>
                  <span className="text-fg-secondary lg:text-center">x{quantity}</span>
                  <span className="ml-auto font-semibold lg:ml-0 lg:text-right">{formatPrice(Number(itemPrice(item)) * quantity)}</span>
                </div>
              </div>
            </div>
            );
          })}
          <VoucherPicker sellerId={group.sellerId} vouchers={applied[index].list} selected={applied[index].code} />
          {/* Figma 71:6071: tạm tính · phí ship (miễn phí khi đủ ngưỡng) · voucher · tổng đơn */}
          <div className="flex flex-col items-end gap-1 border-t border-border px-4 py-4 text-fg-secondary md:px-6">
            <p>Tạm tính: {formatPrice(group.subtotal)}</p>
            <p>
              Phí vận chuyển: {group.shippingFee ? formatPrice(group.shippingFee) : <span className="text-success">Miễn phí vận chuyển</span>}
            </p>
            {group.freeShippingGap > 0 && (
              <p className="text-caption text-brand">Mua thêm {formatPrice(group.freeShippingGap)} để được miễn phí vận chuyển</p>
            )}
            {applied[index].voucher && (
              <p className="text-success">
                Voucher {applied[index].voucher!.code}: -{formatPrice(applied[index].voucher!.discount + applied[index].voucher!.shippingDiscount)}
              </p>
            )}
            <p className="flex items-center gap-3 text-fg">
              Tổng đơn:{' '}
              <span className="text-price text-brand">
                {formatPrice(group.total - (applied[index].voucher ? applied[index].voucher!.discount + applied[index].voucher!.shippingDiscount : 0))}
              </span>
            </p>
          </div>
        </section>
      ))}
      <section className="flex flex-col gap-2 rounded-md bg-surface px-4 py-4 md:px-6">
        <p className="font-medium">Phương thức thanh toán</p>
        <p className="w-fit rounded-sm border border-brand bg-brand-subtle px-4 py-2 text-brand">Thanh toán khi nhận hàng (COD)</p>
      </section>
    </PlaceOrder>
  );
}
