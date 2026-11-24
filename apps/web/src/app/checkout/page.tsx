import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Banknote, Store, Wallet } from 'lucide-react';
import { getCart, splitCart } from '@/lib/cart';
import { getAddresses } from '@/lib/addresses';
import { api } from '@/lib/api';
import { getUsers } from '@/lib/catalog';
import { formatPrice, shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { CheckoutPreview } from '@/lib/types';
import { ProductImage } from '@/components/product-card';
import { Badge, Breadcrumb } from '@/components/ui';
import { SHIPPING_FEE } from '@ecommerce/shared';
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
  const [{ items }, preview] = await Promise.all([
    getCart('/checkout'),
    authed('/checkout', (token) => api<CheckoutPreview>('/orders/preview', { method: 'POST', token })),
  ]);
  const { groups, unavailable } = splitCart(items);
  // Giỏ trống / còn sp không bán được / hết hàng → quay lại giỏ xử lý
  if (!groups.length || unavailable.length || preview.unavailable.length) redirect('/cart');
  const [sellers, addresses] = await Promise.all([getUsers(groups.map((group) => group.sellerId)), getAddresses('/checkout')]);
  const pricing = new Map(preview.groups.map((group) => [group.sellerId, group]));

  return (
    <PlaceOrder
      addresses={addresses}
      total={formatPrice(preview.total)}
      breakdown={`Tạm tính ${formatPrice(preview.subtotal)} · Phí vận chuyển ${Number(preview.shippingFee) ? formatPrice(preview.shippingFee) : 'Miễn phí'}`}
      summary={`${groups.length} đơn · ${items.reduce((count, item) => count + item.quantity, 0)} sản phẩm`}
      payment={<PaymentCard />}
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
          {group.items.map(({ product, quantity }) => (
            // < lg: thumb + (tên / hàng "đơn giá ×SL … thành tiền"); ≥ lg: `lg:contents` → 5 cột
            <div
              key={product.id}
              className="flex gap-3 border-t border-border px-4 py-3 md:px-6 lg:grid lg:grid-cols-[56px_1fr_140px_100px_140px] lg:items-center lg:gap-4"
            >
              <ProductImage product={product} className="size-14 shrink-0" iconClassName="size-6" />
              <div className="flex min-w-0 flex-1 flex-col gap-1 lg:contents">
                <span className="line-clamp-2">{product.name}</span>
                <div className="flex items-center gap-2 lg:contents">
                  <span className="text-fg-secondary lg:text-right">{formatPrice(product.price)}</span>
                  <span className="text-fg-secondary lg:text-center">x{quantity}</span>
                  <span className="ml-auto font-semibold lg:ml-0 lg:text-right">{formatPrice(Number(product.price) * quantity)}</span>
                </div>
              </div>
            </div>
          ))}
          <GroupFooter pricing={pricing.get(group.sellerId)!} />
        </section>
      ))}
    </PlaceOrder>
  );
}

// Tạm tính · Phí vận chuyển (miễn phí / mua thêm N ₫) · Tổng đơn (Figma 4.13 Group Footer)
function GroupFooter({ pricing }: { pricing: CheckoutPreview['groups'][number] }) {
  const free = !Number(pricing.shippingFee);
  return (
    <div className="flex flex-col items-end gap-2 border-t border-border px-4 py-4 md:px-6">
      <p className="flex gap-4 text-fg-secondary">
        Tạm tính <span className="w-32 text-right text-fg">{formatPrice(pricing.subtotal)}</span>
      </p>
      <div className="flex flex-col items-end gap-1">
        <p className="flex items-center gap-4 text-fg-secondary">
          Phí vận chuyển
          <span className="flex w-32 items-center justify-end gap-2 text-fg">
            {free ? (
              <>
                <span className="text-caption text-fg-muted line-through">{formatPrice(SHIPPING_FEE)}</span>
                {formatPrice(0)}
              </>
            ) : (
              formatPrice(pricing.shippingFee)
            )}
          </span>
        </p>
        {free ? (
          <Badge tone="success">Miễn phí vận chuyển</Badge>
        ) : (
          <span className="text-caption text-fg-muted">Mua thêm {formatPrice(pricing.freeShippingRemaining)} để được miễn phí vận chuyển</span>
        )}
      </div>
      <p className="flex items-center gap-3">
        Tổng đơn: <span className="text-price text-brand">{formatPrice(pricing.total)}</span>
      </p>
    </div>
  );
}

// COD chọn sẵn, VNPay "Sắp có" (task 9.6)
function PaymentCard() {
  return (
    <section className="flex flex-col gap-3 rounded-md bg-surface px-4 py-4 md:px-6 md:py-5">
      <h2 className="flex items-center gap-2 text-h3 text-brand">
        <Wallet className="size-5" />
        Phương thức thanh toán
      </h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-center gap-3 rounded-md border-2 border-brand bg-brand-subtle p-4" aria-checked role="radio">
          <span className="flex size-5 items-center justify-center rounded-full border-2 border-brand">
            <span className="size-2.5 rounded-full bg-brand" />
          </span>
          <Banknote className="size-5 text-brand" />
          <span className="font-medium">Thanh toán khi nhận hàng (COD)</span>
        </div>
        <div className="flex items-center gap-3 rounded-md border border-border bg-muted p-4 text-fg-muted" aria-disabled role="radio" aria-checked={false}>
          <span className="size-5 rounded-full border-2 border-border" />
          <span className="flex-1">VNPay</span>
          <Badge>Sắp có</Badge>
        </div>
      </div>
    </section>
  );
}
