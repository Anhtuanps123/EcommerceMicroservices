import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { api, ApiError } from '@/lib/api';
import { getUsers } from '@/lib/catalog';
import { buyerName, formatDateTime, formatPrice, ORDER_STATUS, orderCode, shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { Order } from '@/lib/types';
import { InvoiceToolbar } from '@/components/print-button';

export const metadata: Metadata = { title: 'Hoá đơn — MarketHub' };

const PAYMENT_STATUS = { UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', CANCELLED: 'Đã huỷ', REFUNDED: 'Đã hoàn tiền' } as const;

export default function InvoicePage({ params }: PageProps<'/orders/[id]/invoice'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải hoá đơn...</p>}>
      <Invoice params={params} />
    </Suspense>
  );
}

// Hoá đơn A4 (10.13): snapshot theo đơn (giá, phân loại, phí ship, giảm giá lúc đặt); buyer / seller của đơn / ADMIN
async function Invoice({ params }: Pick<PageProps<'/orders/[id]/invoice'>, 'params'>) {
  const { id } = await params;
  const order = await authed(`/orders/${id}/invoice`, (token) => api<Order>(`/orders/${id}`, { token })).catch((error) => {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  const users = await getUsers([order.buyerId, order.sellerId]);
  const deliveredAt = order.history?.find((entry) => entry.status === 'DELIVERED')?.createdAt;
  const discount = Number(order.discount) + Number(order.shippingDiscount);

  return (
    <div className="mx-auto flex max-w-[210mm] flex-col gap-4">
      <InvoiceToolbar />
      <article className="flex flex-col gap-6 rounded-md bg-surface p-6 text-body shadow-card md:p-10 print:rounded-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-h2 font-semibold text-brand">MarketHub</p>
            <p className="text-caption text-fg-secondary">Sàn thương mại điện tử đa người bán</p>
          </div>
          <div className="text-right">
            <h1 className="text-h1 font-semibold">HOÁ ĐƠN BÁN HÀNG</h1>
            <p className="text-caption text-fg-secondary">Số: {orderCode(order.id)}</p>
          </div>
        </header>

        <dl className="grid gap-x-6 gap-y-1 text-caption sm:grid-cols-2">
          <Row label="Mã đơn" value={order.id.toUpperCase()} />
          <Row label="Trạng thái" value={ORDER_STATUS[order.status].label} />
          <Row label="Ngày đặt" value={formatDateTime(order.createdAt)} />
          <Row label="Ngày giao" value={deliveredAt ? formatDateTime(deliveredAt) : '—'} />
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <Party title="Người bán" lines={[shopName(users.get(order.sellerId), order.sellerId), `Mã shop: ${order.sellerId.slice(0, 8).toUpperCase()}`]} />
          <Party
            title="Người mua"
            lines={[
              buyerName(users.get(order.buyerId), order.buyerId),
              ...(order.address ? [`Nhận hàng: ${order.recipient} · ${order.phone}`, order.address] : []),
            ]}
          />
        </div>

        <table className="w-full border-collapse text-caption">
          <thead>
            <tr className="border-y border-border bg-muted text-left">
              <th className="px-2 py-2 font-medium">#</th>
              <th className="px-2 py-2 font-medium">Sản phẩm</th>
              <th className="px-2 py-2 text-right font-medium">Đơn giá</th>
              <th className="px-2 py-2 text-right font-medium">SL</th>
              <th className="px-2 py-2 text-right font-medium">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={item.id} className="border-b border-border align-top">
                <td className="px-2 py-2">{index + 1}</td>
                <td className="px-2 py-2">
                  {item.name}
                  {(item.variantLabel || item.sku) && (
                    <span className="block text-fg-muted">{[item.variantLabel && `Phân loại: ${item.variantLabel}`, item.sku && `SKU: ${item.sku}`].filter(Boolean).join(' · ')}</span>
                  )}
                </td>
                <td className="px-2 py-2 text-right whitespace-nowrap">{formatPrice(item.price)}</td>
                <td className="px-2 py-2 text-right">{item.quantity}</td>
                <td className="px-2 py-2 text-right whitespace-nowrap">{formatPrice(Number(item.price) * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto flex w-full max-w-xs flex-col gap-1 text-caption">
          <Row label="Tạm tính" value={formatPrice(order.subtotal)} />
          <Row label="Phí vận chuyển" value={formatPrice(order.shippingFee)} />
          {discount > 0 && <Row label={`Giảm giá${order.voucherCode ? ` (${order.voucherCode})` : ''}`} value={`−${formatPrice(discount)}`} />}
          <div className="mt-1 flex justify-between border-t border-border pt-2 text-body font-semibold">
            <dt>Tổng thanh toán</dt>
            <dd className="text-brand">{formatPrice(order.total)}</dd>
          </div>
          <Row label="Thanh toán" value={`COD · ${PAYMENT_STATUS[order.paymentStatus]}`} />
        </dl>

        <footer className="border-t border-border pt-4 text-caption text-fg-muted">
          Chứng từ mua hàng điện tử do MarketHub tạo từ dữ liệu đơn hàng, <strong>không phải hoá đơn giá trị gia tăng (GTGT)</strong>. In lúc{' '}
          {formatDateTime(new Date().toISOString())}.
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-fg-secondary">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

function Party({ title, lines }: { title: string; lines: string[] }) {
  return (
    <section className="rounded-sm border border-border p-3 text-caption">
      <h2 className="mb-1 font-semibold text-fg">{title}</h2>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}
