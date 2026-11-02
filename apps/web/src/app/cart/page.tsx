import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingCart, Store } from 'lucide-react';
import { clearCart } from '@/lib/cart-actions';
import { CART_GRID, getCart, splitCart } from '@/lib/cart';
import { getUsers } from '@/lib/catalog';
import { formatPrice, shopName } from '@/lib/format';
import { EmptyState, buttonClass, cx } from '@/components/ui';
import { CartRow } from './cart-row';

export const metadata: Metadata = { title: 'Giỏ hàng — MarketHub' };

export default function CartPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải giỏ hàng...</p>}>
      <CartView />
    </Suspense>
  );
}

async function CartView() {
  const { items } = await getCart('/cart');
  const { groups, unavailable, total } = splitCart(items);
  const sellers = await getUsers(groups.map((group) => group.sellerId));
  const title = <h1 className="text-h1">Giỏ hàng ({items.length} sản phẩm)</h1>;

  if (!items.length)
    return (
      <div className="flex flex-col gap-4">
        {title}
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
      {title}
      <div className={cx(CART_GRID, 'rounded-md bg-surface py-4 text-center text-fg-secondary')}>
        <span className="text-left">Sản phẩm</span>
        <span>Đơn giá</span>
        <span>Số lượng</span>
        <span>Thành tiền</span>
        <span>Thao tác</span>
      </div>

      {groups.map((group) => (
        <section key={group.sellerId} className="rounded-md bg-surface">
          <div className="flex items-center gap-2 px-6 py-4 font-medium">
            <Store className="size-5" />
            {shopName(sellers.get(group.sellerId), group.sellerId)}
            <Link href={`/shop/${group.sellerId}`} className="ml-2 text-brand hover:underline">
              Xem shop ›
            </Link>
          </div>
          {group.items.map((item) => (
            <CartRow key={item.productId} item={item} grid={CART_GRID} />
          ))}
        </section>
      ))}

      {unavailable.length > 0 && (
        <>
          <section className="rounded-md bg-surface">
            <p className="px-6 py-4 font-medium text-fg-muted">Sản phẩm không còn bán</p>
            {unavailable.map((item) => (
              <CartRow key={item.productId} item={item} grid={CART_GRID} />
            ))}
          </section>
          <p className="rounded-md bg-warning-subtle px-6 py-3 text-warning">Giỏ có sản phẩm không còn bán — hãy xoá trước khi đặt hàng.</p>
        </>
      )}

      <section className="flex items-center gap-6 rounded-md bg-surface px-6 py-5">
        <form action={clearCart} className="flex-1">
          <button className="text-fg-secondary hover:text-brand">Xoá tất cả</button>
        </form>
        <div className="flex flex-col items-end gap-1">
          <p className="flex items-center gap-3">
            Tổng thanh toán ({items.length - unavailable.length} sản phẩm):
            <span className="text-price-lg text-brand">{formatPrice(total)}</span>
          </p>
          <p className="text-caption text-fg-muted">Sẽ tạo {groups.length} đơn hàng — mỗi người bán 1 đơn</p>
        </div>
        {unavailable.length ? (
          <span className={buttonClass('primary', 'pointer-events-none h-12 w-50 opacity-50')}>Đặt hàng</span>
        ) : (
          <Link href="/checkout" className={buttonClass('primary', 'h-12 w-50')}>
            Đặt hàng
          </Link>
        )}
      </section>
    </div>
  );
}
