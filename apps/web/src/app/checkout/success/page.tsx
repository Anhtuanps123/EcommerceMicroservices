import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Check } from 'lucide-react';
import { api } from '@/lib/api';
import { getUsers, idParam } from '@/lib/catalog';
import { awaitingPayment, formatPrice, orderCode, PAYMENT_METHOD, shopName } from '@/lib/format';
import { PayButton } from '@/components/pay-button';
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
  const unpaid = orders.filter(awaitingPayment);
  const method = orders[0].paymentMethod;

  return (
    <section className="mx-auto flex w-full max-w-180 flex-col items-center gap-4 rounded-md bg-surface p-5 text-center md:p-8">
      <div className="flex size-18 items-center justify-center rounded-full bg-success-subtle text-success">
        <Check className="size-10" />
      </div>
      <h1 className="text-h1">Đặt hàng thành công</h1>
      <p className="text-fg-secondary">
        Đã tạo {orders.length} đơn hàng. Người bán sẽ xác nhận đơn của bạn.
        <br />
        {method === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : PAYMENT_METHOD[method]} — tổng đã gồm phí vận chuyển.
      </p>
      {!!unpaid.length && method !== 'COD' && (
        <div role="alert" className="flex w-full flex-col items-center gap-3 rounded-md border border-warning bg-warning-subtle p-4">
          <p>Đơn chưa được thanh toán. Hãy thanh toán để người bán xác nhận đơn.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <PayButton orderIds={unpaid.map((order) => order.id)} method={method} />
          </div>
        </div>
      )}
      <div className="w-full rounded-md border border-border">
        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/orders/${order.id}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-border px-4 py-3 text-left not-first:border-t hover:bg-muted md:flex"
          >
            {/* Mobile 2 dòng: "Đơn · Badge" / "Người bán · tổng" */}
            <span className="font-medium md:w-28">Đơn {orderCode(order.id)}</span>
            <span className="order-2 truncate text-fg-secondary md:order-none md:flex-1">{shopName(sellers.get(order.sellerId), order.sellerId)}</span>
            <span className="order-2 text-price text-brand md:order-none">{formatPrice(order.total)}</span>
            <span className="order-1 justify-self-end md:order-none">
              <StatusBadge status={order.status} />
            </span>
          </Link>
        ))}
      </div>
      <div className="flex w-full flex-col-reverse gap-3 pt-2 md:w-auto md:flex-row">
        <Link href="/" className={buttonClass('ghost', 'h-11 border border-border md:w-45')}>
          Tiếp tục mua sắm
        </Link>
        <Link href="/orders" className={buttonClass('primary', 'h-11 md:w-45')}>
          Xem đơn hàng
        </Link>
      </div>
    </section>
  );
}
