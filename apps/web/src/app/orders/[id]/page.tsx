import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { api, ApiError } from '@/lib/api';
import { getSeller } from '@/lib/catalog';
import { awaitingPayment, formatDateTime, orderCode, RETURN_STATUS, shopName } from '@/lib/format';
import { PayButton } from '@/components/pay-button';
import { authed } from '@/lib/session';
import type { Order } from '@/lib/types';
import { RETURN_WINDOW_DAYS } from '@ecommerce/shared';
import { OrderButtons } from '@/components/order-buttons';
import { ReturnButton } from '@/components/return-form';
import { ReorderButton } from '@/components/reorder-button';
import { OrderInfo, OrderItems, OrderStatusCard, OrderTracking } from '@/components/order';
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
  // Trả hàng (10.7): trong 7 ngày kể từ lúc giao, mỗi đơn 1 yêu cầu
  const deliveredAt = order.history?.find((entry) => entry.status === 'DELIVERED')?.createdAt;
  const canReturn = order.status === 'DELIVERED' && !order.returnRequest && !!deliveredAt && Date.now() - new Date(deliveredAt).getTime() < RETURN_WINDOW_DAYS * 86_400_000;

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
          ...(order.address ? [['Nhận hàng', `${order.recipient} · ${order.phone} · ${order.address}`] as [string, string]] : []),
        ]}
      />
      <OrderTracking order={order} />
      <OrderItems order={order} totalLabel="Tổng tiền" reviewable />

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
          {awaitingPayment(order) && order.paymentMethod !== 'COD' && <PayButton orderIds={[order.id]} method={order.paymentMethod} className="flex-1 md:flex-none" />}
          {canReturn && <ReturnButton order={order} />}
          {order.returnRequest && (
            <Link href={`/returns/${order.returnRequest.id}`} className={buttonClass('secondary', 'h-10 flex-1 px-4 whitespace-nowrap md:flex-none')}>
              Trả hàng: {RETURN_STATUS[order.returnRequest.status].label}
            </Link>
          )}
          {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && <ReorderButton orderId={order.id} />}
          <Link href={`/orders/${order.id}/invoice`} className={buttonClass('ghost', 'h-10 flex-1 border border-border bg-surface px-4 whitespace-nowrap md:flex-none')}>
            Hoá đơn
          </Link>
          <Link href="/orders" className={buttonClass('ghost', 'h-10 flex-1 border border-border bg-surface px-2 whitespace-nowrap md:flex-none md:px-4')}>
            Quay lại danh sách
          </Link>
        </div>
      </div>
    </div>
  );
}
