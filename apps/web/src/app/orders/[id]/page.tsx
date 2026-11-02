import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { api, ApiError } from '@/lib/api';
import { getSeller } from '@/lib/catalog';
import { formatDateTime, orderCode, shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { Order } from '@/lib/types';
import { OrderButtons } from '@/components/order-buttons';
import { OrderInfo, OrderItems, OrderStatusCard } from '@/components/order';
import { Breadcrumb, Button, buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Chi tiết đơn hàng — MarketHub' };

export default function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải đơn hàng...</p>}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: Pick<PageProps<'/orders/[id]'>, 'params'>) {
  const { id } = await params;
  // 400 id sai / 403 đơn người khác / 404 → không tìm thấy
  const order = await authed(`/orders/${id}`, (token) => api<Order>(`/orders/${id}`, { token })).catch((error) => {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  const seller = await getSeller(order.sellerId);

  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Đơn hàng của tôi', href: '/orders' }, { label: `Đơn ${orderCode(order.id)}` }]} />

      <OrderStatusCard order={order} />

      <OrderInfo
        rows={[
          ['Mã đơn', order.id.toUpperCase()],
          [
            'Người bán',
            <>
              {shopName(seller, order.sellerId)}
              <Link href={`/shop/${order.sellerId}`} className="ml-3 text-brand hover:underline">
                Xem shop ›
              </Link>
            </>,
          ],
          ['Ngày đặt', formatDateTime(order.createdAt)],
        ]}
      />
      <OrderItems order={order} totalLabel="Tổng tiền" />

      <div className="flex items-center justify-end gap-3">
        {/* OrderButtons luôn render: huỷ lỗi (seller vừa xác nhận) → refresh đổi status vẫn giữ câu báo lỗi */}
        {order.status !== 'PENDING' && (
          <>
            <span className="text-caption text-fg-muted">Chỉ huỷ được khi đơn đang Chờ xác nhận</span>
            <Button variant="ghost" className="h-10 w-30 border border-border" disabled>
              Huỷ đơn
            </Button>
          </>
        )}
        <OrderButtons orderId={order.id} status={order.status} />
        <Link href="/orders" className={buttonClass('ghost', 'h-10 border border-border bg-surface')}>
          Quay lại danh sách
        </Link>
      </div>
    </div>
  );
}
