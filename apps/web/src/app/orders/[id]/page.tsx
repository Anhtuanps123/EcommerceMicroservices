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
import { OrderInfo, OrderItems, OrderShipping, OrderStatusCard, paymentRow } from '@/components/order';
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
          paymentRow(order),
          ...(order.shippingName
            ? ([
                ['Người nhận', `${order.shippingName} · ${order.shippingPhone}`],
                ['Địa chỉ', order.shippingAddress],
              ] as [string, string][])
            : []),
        ]}
      />
      <OrderShipping
        order={order}
        empty={order.status === 'CANCELLED' ? 'Đơn đã huỷ, không có vận chuyển.' : 'Người bán đang chuẩn bị hàng. Mã vận đơn sẽ hiện khi đơn được giao cho đơn vị vận chuyển.'}
      />
      <OrderItems order={order} totalLabel="Tổng thanh toán" />

      {/* < md: note trên, nút chia đều */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
        {order.status !== 'PENDING' && <span className="text-center text-caption text-fg-muted">Chỉ huỷ được khi đơn đang Chờ xác nhận</span>}
        <div className="flex flex-wrap items-center gap-3">
          {/* OrderButtons luôn render: huỷ lỗi (seller vừa xác nhận) → refresh đổi status vẫn giữ câu báo lỗi */}
          {order.status !== 'PENDING' && (
            <Button variant="ghost" className="h-10 flex-1 border border-border md:w-30 md:flex-none" disabled>
              Huỷ đơn
            </Button>
          )}
          <OrderButtons orderId={order.id} status={order.status} />
          <Link href="/orders" className={buttonClass('ghost', 'h-10 flex-1 border border-border bg-surface px-2 whitespace-nowrap md:flex-none md:px-4')}>
            Quay lại danh sách
          </Link>
        </div>
      </div>
    </div>
  );
}
