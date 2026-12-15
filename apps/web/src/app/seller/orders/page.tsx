import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingBag } from 'lucide-react';
import { api, query } from '@/lib/api';
import { getUsers, pageParam, textParam } from '@/lib/catalog';
import { ORDER_STATUS, buyerName, awaitingPayment } from '@/lib/format';
import { authed, requireSeller } from '@/lib/session';
import type { Order, OrderStatus, Paged } from '@/lib/types';
import { OrderButtons } from '@/components/order-buttons';
import { OrderCard } from '@/components/order';
import { Pagination } from '@/components/pagination';
import { ScrollTabs } from '@/components/scroll-tabs';
import { EmptyState, buttonClass, cx } from '@/components/ui';

export const metadata: Metadata = { title: 'Đơn hàng — Kênh người bán' };

const LIMIT = 10;

export default function SellerOrdersPage({ searchParams }: PageProps<'/seller/orders'>) {
  return (
    <>
      <h1 className="text-h1">Đơn hàng</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải đơn hàng...</p>}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrderList({ searchParams }: Pick<PageProps<'/seller/orders'>, 'searchParams'>) {
  const params = await searchParams;
  const status = textParam(params.status) in ORDER_STATUS ? (textParam(params.status) as OrderStatus) : '';
  const page = pageParam(params.page);
  const href = (next: { status?: string; page?: number }) => `/seller/orders${query({ status, page, ...next })}`;
  await requireSeller(href({}));
  const { items: orders, total } = await authed(href({}), (token) =>
    api<Paged<Order>>(`/orders/seller${query({ status, page, limit: LIMIT })}`, { token }),
  );
  const buyers = await getUsers(orders.map((order) => order.buyerId));

  return (
    <>
      <ScrollTabs className="rounded-md bg-surface">
        {[['', 'Tất cả'] as const, ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [key, label] as const)].map(([key, label]) => (
          <Link
            key={key}
            href={href({ status: key, page: undefined })}
            aria-current={key === status ? 'page' : undefined}
            className={cx('shrink-0 border-b-2 px-4 py-3 text-center whitespace-nowrap md:flex-1 md:px-0', key === status ? 'border-brand font-medium text-brand' : 'border-transparent hover:text-brand')}
          >
            {label}
          </Link>
        ))}
      </ScrollTabs>

      {!orders.length ? (
        <div className="rounded-md bg-surface">
          <EmptyState icon={ShoppingBag} title="Chưa có đơn hàng" description="Đơn người mua đặt sản phẩm của bạn sẽ hiển thị ở đây.">
            <Link href="/seller/products" className={buttonClass('primary', 'mt-4 w-50')}>
              Quản lý sản phẩm
            </Link>
          </EmptyState>
        </div>
      ) : (
        <>
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              party={buyerName(buyers.get(order.buyerId), order.buyerId)}
              actions={
                <>
                  <Link href={`/seller/orders/${order.id}`} className={buttonClass('ghost', 'h-10 flex-1 border border-border md:w-30 md:flex-none')}>
                    Xem chi tiết
                  </Link>
                  <OrderButtons orderId={order.id} status={order.status} seller unpaid={awaitingPayment(order)} />
                </>
              }
            />
          ))}
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </>
      )}
    </>
  );
}
