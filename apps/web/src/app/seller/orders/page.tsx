import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingBag } from 'lucide-react';
import { api, query } from '@/lib/api';
import { getUsers, pageParam, textParam } from '@/lib/catalog';
import { ORDER_STATUS, buyerName } from '@/lib/format';
import { authed, requireSeller } from '@/lib/session';
import type { Order, OrderStatus, Paged } from '@/lib/types';
import { OrderButtons } from '@/components/order-buttons';
import { OrderCard } from '@/components/order';
import { Pagination } from '@/components/pagination';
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
      <nav className="flex rounded-md bg-surface">
        {[['', 'Tất cả'] as const, ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [key, label] as const)].map(([key, label]) => (
          <Link
            key={key}
            href={href({ status: key, page: undefined })}
            className={cx('flex-1 border-b-2 py-3 text-center', key === status ? 'border-brand font-medium text-brand' : 'border-transparent hover:text-brand')}
          >
            {label}
          </Link>
        ))}
      </nav>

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
              totalLabel="Doanh thu đơn"
              actions={
                <>
                  <Link href={`/seller/orders/${order.id}`} className={buttonClass('ghost', 'ml-3 h-10 w-30 border border-border')}>
                    Xem chi tiết
                  </Link>
                  <OrderButtons orderId={order.id} status={order.status} seller />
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
