import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Check } from 'lucide-react';
import { api } from '@/lib/api';
import { getUsers, idParam } from '@/lib/catalog';
import { formatPrice, orderCode, shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { Order } from '@/lib/types';
import { StatusBadge } from '@/components/order';
import { buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Đặt hàng thành công — MarketHub' };

export default function SuccessPage({ searchParams }: PageProps<'/checkout/success'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
      <Success searchParams={searchParams} />
    </Suspense>
  );
}

// ?ids=a,b (id các đơn vừa tạo từ placeOrder)
async function Success({ searchParams }: Pick<PageProps<'/checkout/success'>, 'searchParams'>) {
  const ids = String((await searchParams).ids ?? '')
    .split(',')
    .map((id) => idParam(id))
    .filter(Boolean);
  const orders = (
    await authed('/orders', (token) => Promise.all(ids.map((id) => api<Order>(`/orders/${id}`, { token }).catch(() => null))))
  ).filter((order) => order !== null);
  if (!orders.length) redirect('/orders');
  const sellers = await getUsers(orders.map((order) => order.sellerId));

  return (
    <section className="mx-auto flex w-180 flex-col items-center gap-4 rounded-md bg-surface p-8">
      <div className="flex size-18 items-center justify-center rounded-full bg-success-subtle text-success">
        <Check className="size-10" />
      </div>
      <h1 className="text-h1">Đặt hàng thành công</h1>
      <p className="text-fg-secondary">Đã tạo {orders.length} đơn hàng. Người bán sẽ xác nhận đơn của bạn.</p>
      <div className="w-full rounded-md border border-border">
        {orders.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`} className="flex items-center gap-4 border-border px-4 py-3 not-first:border-t hover:bg-muted">
            <span className="w-28 font-medium">Đơn {orderCode(order.id)}</span>
            <span className="flex-1 text-fg-secondary">{shopName(sellers.get(order.sellerId), order.sellerId)}</span>
            <span className="text-price text-brand">{formatPrice(order.total)}</span>
            <StatusBadge status={order.status} />
          </Link>
        ))}
      </div>
      <div className="flex gap-3 pt-2">
        <Link href="/" className={buttonClass('ghost', 'h-11 w-45 border border-border')}>
          Tiếp tục mua sắm
        </Link>
        <Link href="/orders" className={buttonClass('primary', 'h-11 w-45')}>
          Xem đơn hàng
        </Link>
      </div>
    </section>
  );
}
