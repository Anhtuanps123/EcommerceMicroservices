import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingCart, Store } from 'lucide-react';
import { clearCart } from '@/lib/cart-actions';
import { CART_GRID, getCart, itemKey, splitCart } from '@/lib/cart';
import { getBoughtTogether, getUsers } from '@/lib/catalog';
import { readMergeResult } from '@/lib/guest-cart';
import { getToken } from '@/lib/session';
import { MergeNotice } from '@/components/merge-notice';
import { formatPrice, shopName } from '@/lib/format';
import { StickyBar } from '@/components/sticky-bar';
import { ProductGrid } from '@/components/product-card';
import { EmptyState, buttonClass, cx } from '@/components/ui';
import { CartRow } from './cart-row';
import { SelectBox } from './select-box';

export const metadata: Metadata = { title: 'Giỏ hàng — MarketHub' };

export default function CartPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải giỏ hàng...</p>}>
      <CartView />
    </Suspense>
  );
}

async function CartView() {
  const [{ items }, guest, merged] = await Promise.all([getCart('/cart'), getToken().then((token) => !token), readMergeResult()]);
  const { groups, unavailable, total } = splitCart(items);
  const sellers = await getUsers(groups.map((group) => group.sellerId));
  const title = (
    <h1 className="text-h1">
      Giỏ hàng ({items.length}
      <span className="hidden md:inline"> sản phẩm</span>)
    </h1>
  );
  const clearButton = (className: string) => (
    <form action={clearCart} className={className}>
      <button className="text-fg-secondary hover:text-brand">Xoá tất cả</button>
    </form>
  );
  const available = groups.flatMap((group) => group.items);
  const selectedItems = available.filter((item) => item.selected);
  const selectedGroups = groups.filter((group) => group.items.some((item) => item.selected));
  const selectAll = (className?: string) => (
    <SelectBox checked={!!available.length && selectedItems.length === available.length} items={available} label={`Chọn tất cả (${available.length})`} className={className} />
  );
  const orderButton = (className: string) =>
    unavailable.length || !selectedItems.length ? (
      <span className={buttonClass('primary', cx('pointer-events-none opacity-50', className))}>Đặt hàng</span>
    ) : (
      <Link href={guest ? '/login?next=/checkout' : '/checkout'} className={buttonClass('primary', className)}>
        Đặt hàng
      </Link>
    );
  const count = selectedItems.length;
  const note = (
    <p className="text-caption text-fg-muted">
      {count ? `Sẽ tạo ${selectedGroups.length} đơn hàng — mỗi người bán 1 đơn` : 'Hãy tick sản phẩm muốn mua'}
    </p>
  );

  if (!items.length)
    return (
      <div className="flex flex-col gap-4">
        {title}
        <MergeNotice result={merged} />
        <div className="rounded-md bg-surface">
          <EmptyState icon={ShoppingCart} title="Giỏ hàng của bạn đang trống" description="Hãy thêm sản phẩm vào giỏ để đặt hàng.">
            <Link href="/" className={buttonClass('primary', 'mt-4 w-50')}>
              Tiếp tục mua sắm
            </Link>
          </EmptyState>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {/* < lg: "Xoá tất cả" lên hàng tiêu đề */}
      <div className="flex items-center justify-between gap-4">
        {title}
        {clearButton('lg:hidden')}
      </div>
      <MergeNotice result={merged} />
      {guest && (
        <p className="rounded-md bg-surface px-4 py-3 text-fg-secondary md:px-6">
          Bạn chưa đăng nhập — giỏ hàng đang lưu trên trình duyệt này.{' '}
          <Link href="/login?next=/cart" className="text-brand hover:underline">Đăng nhập</Link> để đặt hàng, sản phẩm sẽ được chuyển vào giỏ của tài khoản.
        </p>
      )}
      <div className={cx(CART_GRID, 'hidden rounded-md bg-surface px-6 py-4 text-center text-fg-secondary')}>
        <span className="col-span-2 flex items-center gap-3 text-left">
          <SelectBox checked={!!available.length && selectedItems.length === available.length} items={available} label="Sản phẩm" />
        </span>
        <span>Đơn giá</span>
        <span>Số lượng</span>
        <span>Thành tiền</span>
        <span>Thao tác</span>
      </div>

      {groups.map((group) => (
        <section key={group.sellerId} className="rounded-md bg-surface">
          <div className="flex items-center gap-2 px-4 py-4 font-medium md:px-6">
            <SelectBox checked={group.items.every((item) => item.selected)} items={group.items} label={`Chọn shop ${shopName(sellers.get(group.sellerId), group.sellerId)}`} className="[&>span]:sr-only" />
            <Store className="size-5" />
            {shopName(sellers.get(group.sellerId), group.sellerId)}
            <Link href={`/shop/${group.sellerId}`} className="ml-2 text-brand hover:underline">
              Xem shop ›
            </Link>
          </div>
          {group.items.map((item) => (
            <CartRow key={itemKey(item)} item={item} grid={CART_GRID} />
          ))}
          {group.subtotal > 0 && (
            <p className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-fg-secondary md:px-6">
              {group.freeShippingGap > 0 && (
                <span className="text-caption text-brand">Mua thêm {formatPrice(group.freeShippingGap)} để được miễn phí vận chuyển</span>
              )}
              <span>Phí vận chuyển: {group.shippingFee ? formatPrice(group.shippingFee) : 'Miễn phí'}</span>
            </p>
          )}
        </section>
      ))}

      {unavailable.length > 0 && (
        <>
          <section className="rounded-md bg-surface">
            <p className="px-4 py-4 font-medium text-fg-muted md:px-6">Sản phẩm không còn bán</p>
            {unavailable.map((item) => (
              <CartRow key={itemKey(item)} item={item} grid={CART_GRID} />
            ))}
          </section>
          <p className="rounded-md bg-warning-subtle px-4 py-3 text-warning md:px-6">Giỏ có sản phẩm không còn bán — hãy xoá trước khi đặt hàng.</p>
        </>
      )}

      <Suspense>
        <BoughtTogether productIds={items.map((item) => item.productId)} />
      </Suspense>

      {/* Checkout Bar: tablet/desktop card, mobile dính đáy */}
      <section className="hidden items-center justify-end gap-6 rounded-md bg-surface px-6 py-5 md:flex">
        {selectAll()}
        {clearButton('hidden flex-1 lg:block')}
        <span className="flex-1 lg:hidden" />
        <div className="flex flex-col items-end gap-1">
          <p className="flex items-center gap-3">
            Tổng thanh toán ({count} sản phẩm):
            <span className="text-price-lg text-brand">{formatPrice(total)}</span>
          </p>
          {note}
        </div>
        {orderButton('h-12 w-50')}
      </section>
      <StickyBar spacer="h-25">
        <div className="flex items-center gap-3">
          {selectAll('[&>span]:sr-only')}
          <div className="flex-1">
            <p className="text-caption text-fg-secondary">Tổng thanh toán ({count} sản phẩm)</p>
            <p className="text-price-lg text-brand">{formatPrice(total)}</p>
          </div>
          {orderButton('h-12 w-35')}
        </div>
        {note}
      </StickyBar>
    </div>
  );
}

// 10.10: người mua các sp trong giỏ cũng mua, bỏ sp đã có trong giỏ; lỗi → ẩn
async function BoughtTogether({ productIds }: { productIds: string[] }) {
  const products = await getBoughtTogether([...new Set(productIds)].slice(0, 30), 6).catch(() => []);
  if (!products.length) return null;
  return (
    <section className="flex flex-col gap-3 rounded-md bg-surface p-4 md:p-6">
      <h2 className="text-h3 text-fg-secondary">THƯỜNG ĐƯỢC MUA KÈM</h2>
      <ProductGrid products={products} row />
    </section>
  );
}
