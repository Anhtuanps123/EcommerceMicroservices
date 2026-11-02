import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Store } from 'lucide-react';
import { getCart, splitCart } from '@/lib/cart';
import { getUsers } from '@/lib/catalog';
import { formatPrice, shopName } from '@/lib/format';
import { ProductImage } from '@/components/product-card';
import { Breadcrumb } from '@/components/ui';
import { PlaceOrder } from './place-order';

export const metadata: Metadata = { title: 'Xác nhận đặt hàng — MarketHub' };

export default function CheckoutPage() {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Giỏ hàng', href: '/cart' }, { label: 'Xác nhận đặt hàng' }]} />
      <h1 className="text-h1">Xác nhận đặt hàng</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
        <Summary />
      </Suspense>
    </div>
  );
}

async function Summary() {
  const { items } = await getCart('/checkout');
  const { groups, unavailable, total } = splitCart(items);
  // Giỏ trống / còn sp không bán được → quay lại giỏ xử lý
  if (!groups.length || unavailable.length) redirect('/cart');
  const sellers = await getUsers(groups.map((group) => group.sellerId));

  return (
    <PlaceOrder
      total={formatPrice(total)}
      summary={`${groups.length} đơn · ${items.reduce((count, item) => count + item.quantity, 0)} sản phẩm`}
    >
      {groups.map((group, index) => (
        <section key={group.sellerId} className="rounded-md bg-surface">
          <div className="flex items-center gap-2 px-6 py-4 font-medium">
            <Store className="size-5" />
            <span className="flex-1">{shopName(sellers.get(group.sellerId), group.sellerId)}</span>
            <span className="text-caption font-normal text-fg-muted">
              Đơn {index + 1}/{groups.length}
            </span>
          </div>
          {group.items.map(({ product, quantity }) => (
            <div key={product.id} className="grid grid-cols-[1fr_140px_100px_140px] items-center gap-4 border-t border-border px-6 py-3">
              <div className="flex items-center gap-4">
                <ProductImage product={product} className="size-14 shrink-0" iconClassName="size-6" />
                <span className="line-clamp-2">{product.name}</span>
              </div>
              <span className="text-right text-fg-secondary">{formatPrice(product.price)}</span>
              <span className="text-center text-fg-secondary">x{quantity}</span>
              <span className="text-right font-semibold">{formatPrice(Number(product.price) * quantity)}</span>
            </div>
          ))}
          <p className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
            Tổng đơn: <span className="text-price text-brand">{formatPrice(group.total)}</span>
          </p>
        </section>
      ))}
    </PlaceOrder>
  );
}
