import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { api, ApiError } from '@/lib/api';
import { getSeller } from '@/lib/catalog';
import { buyerName, formatDateTime, orderCode } from '@/lib/format';
import { authed, requireSeller } from '@/lib/session';
import type { Order } from '@/lib/types';
import { OrderButtons } from '@/components/order-buttons';
import { OrderInfo, OrderItems, OrderShipping, OrderStatusCard, paymentRow } from '@/components/order';
import { Breadcrumb, buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Chi tiết đơn — Kênh người bán' };

export default function SellerOrderPage({ params }: PageProps<'/seller/orders/[id]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải đơn hàng...</p>}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: Pick<PageProps<'/seller/orders/[id]'>, 'params'>) {
  const { id } = await params;
  const user = await requireSeller(`/seller/orders/${id}`);
  const order = await authed(`/seller/orders/${id}`, (token) => api<Order>(`/orders/${id}`, { token })).catch((error) => {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  // Đơn mình mua (không phải đơn của shop) → không hiện ở kênh người bán
  if (order.sellerId !== user.id && user.role !== 'ADMIN') notFound();
  const buyer = await getSeller(order.buyerId);

  return (
    <>
      <Breadcrumb items={[{ label: 'Đơn hàng', href: '/seller/orders' }, { label: `Đơn ${orderCode(order.id)}` }]} />
      <OrderStatusCard order={order} />
      <OrderInfo
        rows={[
          ['Mã đơn', order.id.toUpperCase()],
          ['Người mua', buyerName(buyer, order.buyerId)],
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
        empty={
          order.status === 'CANCELLED' ? (
            'Đơn đã huỷ, không có vận chuyển.'
          ) : (
            <>
              <p className="font-medium text-fg">Chưa có thông tin vận chuyển</p>
              <p className="text-caption">Xác nhận đơn rồi bấm &quot;Bắt đầu giao&quot; để nhập đơn vị vận chuyển và mã vận đơn.</p>
            </>
          )
        }
      />
      <OrderItems order={order} totalLabel={order.paymentMethod === 'COD' ? 'Thu hộ COD' : 'Tổng thanh toán'} />
      <div className="flex flex-wrap items-center gap-3 md:justify-end">
        <OrderButtons orderId={order.id} status={order.status} seller />
        <Link href="/seller/orders" className={buttonClass('ghost', 'h-10 flex-1 border border-border bg-surface px-2 whitespace-nowrap md:flex-none md:px-4')}>
          Quay lại danh sách
        </Link>
      </div>
    </>
  );
}
