import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingBag } from 'lucide-react';
import { api, query } from '@/lib/api';
import { getUsers, pageParam, textParam } from '@/lib/catalog';
import { ORDER_STATUS, shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { Order, OrderStatus, Paged } from '@/lib/types';
import { OrderButtons } from '@/components/order-buttons';
import { ReorderButton } from '@/components/reorder-button';
import { OrderCard } from '@/components/order';
import { Pagination } from '@/components/pagination';
import { ScrollTabs } from '@/components/scroll-tabs';
import { EmptyState, buttonClass, cx } from '@/components/ui';

export const metadata: Metadata = { title: 'Đơn hàng của tôi — MarketHub' };

const LIMIT = 10;

export default function OrdersPage({ searchParams }: PageProps<'/orders'>) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-h1">Đơn hàng của tôi</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải đơn hàng...</p>}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderList({ searchParams }: Pick<PageProps<'/orders'>, 'searchParams'>) {
  const params = await searchParams;
  // ?status lạ → Tất cả
  const status = textParam(params.status) in ORDER_STATUS ? (textParam(params.status) as OrderStatus) : '';
  const page = pageParam(params.page);
  const href = (next: { status?: string; page?: number }) => `/orders${query({ status, page, ...next })}`;
  const { items: orders, total } = await authed(href({}), (token) =>
    api<Paged<Order>>(`/orders${query({ status, page, limit: LIMIT })}`, { token }),
  );
  const sellers = await getUsers(orders.map((order) => order.sellerId));

  return (
    <>
      {/* < md: 1 hàng cuộn ngang, tab hug */}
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
          <EmptyState icon={ShoppingBag} title="Chưa có đơn hàng" description="Các đơn bạn đặt sẽ hiển thị ở đây.">
            <Link href="/" className={buttonClass('primary', 'mt-4 w-50')}>
              Tiếp tục mua sắm
            </Link>
          </EmptyState>
        </div>
      ) : (
        <>
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              party={
                <>
                  {shopName(sellers.get(order.sellerId), order.sellerId)}
                  <Link href={`/shop/${order.sellerId}`} className="ml-2 text-brand hover:underline">
                    Xem shop ›
                  </Link>
                </>
              }
              actions={
                <>
                  <Link href={`/orders/${order.id}`} className={buttonClass('ghost', 'h-10 flex-1 border border-border md:w-30 md:flex-none')}>
                    Xem chi tiết
                  </Link>
                  <OrderButtons orderId={order.id} status={order.status} />
                  {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && <ReorderButton orderId={order.id} />}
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
