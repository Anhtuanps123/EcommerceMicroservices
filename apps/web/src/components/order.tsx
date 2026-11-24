// Hiển thị đơn hàng dùng chung buyer / seller (Figma: Order Card, Status Step)
import { Fragment, type ReactNode } from 'react';
import { Check, Image as ImageIcon, Store, Truck, X } from 'lucide-react';
import { CARRIERS, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatDateTime, formatPrice, orderCode } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { CopyButton } from './copy-button';
import { Badge, cx } from './ui';

export const StatusBadge = ({ status }: { status: OrderStatus }) => <Badge tone={ORDER_STATUS[status].tone}>{ORDER_STATUS[status].label}</Badge>;

// OrderItem là snapshot (không có ảnh) → icon placeholder
export const ItemThumb = () => (
  <div className="flex size-14 shrink-0 items-center justify-center bg-page text-fg-muted">
    <ImageIcon className="size-6" />
  </div>
);

// Tiêu đề chi tiết đơn: mã + Badge + Status Step
export const OrderStatusCard = ({ order }: { order: Order }) => (
  <section className="flex flex-col gap-6 rounded-md bg-surface p-4 md:p-6">
    <div className="flex items-center justify-between">
      <h1 className="text-h2">Đơn {orderCode(order.id)}</h1>
      <StatusBadge status={order.status} />
    </div>
    <StatusSteps status={order.status} />
  </section>
);

// Thông tin đơn: nhãn · giá trị (chi tiết đơn buyer / seller)
export function OrderInfo({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <section className="flex flex-col gap-3 rounded-md bg-surface p-4 md:p-6">
      <h2 className="text-h3">Thông tin đơn hàng</h2>
      {rows.map(([label, value]) => (
        <p key={label} className="flex">
          <span className="w-22 shrink-0 text-fg-secondary md:w-30">{label}</span>
          <span className="min-w-0 break-words">{value}</span>
        </p>
      ))}
    </section>
  );
}

const ITEM_GRID = 'md:grid md:grid-cols-[56px_1fr_140px_100px_140px] md:items-center md:gap-4';

const shippingFeeText = (fee: string) => (Number(fee) ? formatPrice(fee) : 'Miễn phí');

// Dòng "Thanh toán" ở Thông tin đơn: phương thức + Badge trạng thái
export const paymentRow = (order: Order): [string, ReactNode] => [
  'Thanh toán',
  <span key="payment" className="inline-flex flex-wrap items-center gap-2">
    {PAYMENT_METHOD[order.paymentMethod]}
    <Badge tone={PAYMENT_STATUS[order.paymentStatus].tone}>{PAYMENT_STATUS[order.paymentStatus].label}</Badge>
  </span>,
];

// Bảng item snapshot + Tạm tính · Phí vận chuyển · tổng (buyer: Tổng thanh toán, seller: Thu hộ COD); < md: dòng "đơn giá ×SL … thành tiền"
export function OrderItems({ order, totalLabel }: { order: Order; totalLabel: string }) {
  return (
    <section className="rounded-md bg-surface">
      <div className={cx(ITEM_GRID, 'hidden px-6 py-4 text-fg-secondary')}>
        <span className="col-span-2">Sản phẩm</span>
        <span className="text-right">Đơn giá</span>
        <span className="text-center">Số lượng</span>
        <span className="text-right">Thành tiền</span>
      </div>
      {order.items.map((item) => (
        <div key={item.id} className={cx(ITEM_GRID, 'flex gap-3 border-t border-border px-4 py-3 max-md:nth-2:border-t-0 md:px-6')}>
          <ItemThumb />
          <div className="flex min-w-0 flex-1 flex-col gap-1 md:contents">
            <span className="line-clamp-2">{item.name}</span>
            <div className="flex items-center gap-2 md:contents">
              <span className="text-fg-secondary md:text-right">{formatPrice(item.price)}</span>
              <span className="text-fg-secondary md:text-center">x{item.quantity}</span>
              <span className="ml-auto font-semibold md:ml-0 md:text-right">{formatPrice(Number(item.price) * item.quantity)}</span>
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-col items-end gap-2 border-t border-border px-4 py-4 md:px-6">
        <p className="flex gap-4 text-fg-secondary">
          Tạm tính <span className="w-32 text-right text-fg">{formatPrice(order.subtotal)}</span>
        </p>
        <p className="flex gap-4 text-fg-secondary">
          Phí vận chuyển <span className="w-32 text-right text-fg">{shippingFeeText(order.shippingFee)}</span>
        </p>
        <p className="flex items-center gap-4">
          {totalLabel}: <span className="text-price-lg text-brand">{formatPrice(order.total)}</span>
        </p>
      </div>
    </section>
  );
}

// Mốc lịch sử đơn (timeline)
const HISTORY_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Đặt hàng thành công',
  CONFIRMED: 'Người bán đã xác nhận',
  SHIPPING: 'Đã giao cho đơn vị vận chuyển',
  DELIVERED: 'Giao hàng thành công',
  CANCELLED: 'Đơn hàng đã huỷ',
};

// Thông tin vận chuyển + Lịch sử đơn hàng (Figma 4.13 Shipping Row); empty: chưa có vận đơn
export function OrderShipping({ order, empty }: { order: Order; empty: ReactNode }) {
  const rows: [string, ReactNode][] = order.trackingCode
    ? [
        ['Đơn vị vận chuyển', CARRIERS[order.carrier!]],
        [
          'Mã vận đơn',
          <>
            <span className="font-medium">{order.trackingCode}</span>
            <CopyButton text={order.trackingCode} />
          </>,
        ],
        ['Giao dự kiến', formatDate(order.estimatedDelivery!)],
        ...(order.deliveredAt ? [['Đã giao lúc', formatDateTime(order.deliveredAt)] as [string, string]] : []),
      ]
    : [];
  const note = (status: OrderStatus) =>
    status === 'SHIPPING' && order.trackingCode
      ? `${CARRIERS[order.carrier!]} · ${order.trackingCode}`
      : status === 'DELIVERED' && order.paymentMethod === 'COD'
        ? `Đã thu COD ${formatPrice(order.total)}`
        : null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="flex flex-col gap-3 rounded-md bg-surface p-4 md:p-6">
        <h2 className="flex items-center gap-2 text-h3">
          <Truck className="size-5" />
          Thông tin vận chuyển
        </h2>
        {rows.length ? (
          rows.map(([label, value]) => (
            <p key={label} className="flex">
              <span className="w-34 shrink-0 text-fg-secondary">{label}</span>
              <span className="min-w-0 break-words">{value}</span>
            </p>
          ))
        ) : (
          <div className="rounded-md bg-muted p-4 text-fg-secondary">{empty}</div>
        )}
      </section>
      <section className="flex flex-col gap-3 rounded-md bg-surface p-4 md:p-6">
        <h2 className="text-h3">Lịch sử đơn hàng</h2>
        <ol>
          {order.history?.map((item, index) => (
            <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
              {/* line nối các mốc */}
              {index < order.history!.length - 1 && <span className="absolute top-4 bottom-0 left-[5px] w-0.5 bg-border" />}
              <span
                className={cx(
                  'relative mt-1.5 size-3 shrink-0 rounded-full',
                  index ? 'border-2 border-border bg-surface' : item.status === 'DELIVERED' ? 'bg-success' : 'bg-brand',
                )}
              />
              <div className="flex flex-col">
                <span className={cx(index ? 'text-fg-secondary' : 'font-medium')}>{HISTORY_LABEL[item.status]}</span>
                <span className="text-caption text-fg-muted">{formatDateTime(item.createdAt)}</span>
                {note(item.status) && <span className="text-caption text-fg-secondary">{note(item.status)}</span>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

// party: dòng người bán (buyer xem) / người mua (seller xem); actions: nút ở footer
export function OrderCard({
  order,
  party,
  actions,
  totalLabel = 'Tổng thanh toán',
}: {
  order: Order;
  party: ReactNode;
  actions: ReactNode;
  totalLabel?: string;
}) {
  return (
    <section className="rounded-md bg-surface">
      {/* < md: 2 dòng (người bán / mã đơn + Badge) */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 font-medium md:flex-nowrap md:px-6 md:py-4">
        <Store className="size-5 shrink-0" />
        <span className="min-w-0 flex-1 basis-[calc(100%-1.75rem)] md:basis-auto">{party}</span>
        <span className="flex-1 text-caption font-normal text-fg-muted md:flex-none">
          Đơn {orderCode(order.id)} · {formatDateTime(order.createdAt)}
        </span>
        <StatusBadge status={order.status} />
      </div>
      {order.items.map((item) => (
        <div key={item.id} className="flex items-center gap-3 border-t border-border px-4 py-3 md:gap-4 md:px-6">
          <ItemThumb />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2">{item.name}</p>
            <p className="text-caption text-fg-muted">x{item.quantity}</p>
          </div>
          <span className="shrink-0">{formatPrice(item.price)}</span>
        </div>
      ))}
      {/* < md: tổng tiền trên, nút chia đều full width */}
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 md:flex-row md:items-center md:justify-end md:px-6 md:py-4">
        {/* COD · phí ship · vận đơn (Figma 4.13 Order Card) */}
        <div className="flex flex-wrap items-center gap-2 text-caption text-fg-secondary md:mr-auto">
          <Badge>{order.paymentMethod}</Badge>
          {Number(order.shippingFee) ? <span>Phí vận chuyển {formatPrice(order.shippingFee)}</span> : <Badge tone="success">Miễn phí vận chuyển</Badge>}
          {order.trackingCode && (
            <span>
              {CARRIERS[order.carrier!]} · {order.trackingCode}
            </span>
          )}
        </div>
        <p className="flex items-center justify-end gap-3">
          {totalLabel}: <span className="text-price text-brand">{formatPrice(order.total)}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      </div>
    </section>
  );
}

const STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED'];

// PENDING → CONFIRMED → SHIPPING → DELIVERED; CANCELLED: Chờ xác nhận → Đã huỷ (bước huỷ xem ở Lịch sử đơn hàng)
export function StatusSteps({ status }: { status: OrderStatus }) {
  const steps = status === 'CANCELLED' ? (['PENDING', 'CANCELLED'] as OrderStatus[]) : STEPS;
  const current = steps.indexOf(status);
  return (
    <div className="flex items-start">
      {steps.map((step, index) => {
        const done = index < current || (index === current && step === 'DELIVERED');
        const active = index === current && !done;
        return (
          <Fragment key={step}>
            {index > 0 && <div className={cx('mt-4 h-0.5 min-w-4 flex-1', index <= current && step !== 'CANCELLED' ? 'bg-brand' : 'bg-border')} />}
            <div className="flex shrink-0 flex-col items-center gap-2 md:w-30">
              <span
                className={cx(
                  'flex size-8 items-center justify-center rounded-full border-2 text-caption font-semibold',
                  step === 'CANCELLED'
                    ? 'border-fg-muted bg-fg-muted text-on-brand'
                    : done
                      ? 'border-success bg-success text-on-brand'
                      : active
                        ? 'border-brand bg-brand text-on-brand'
                        : 'border-border text-fg-muted',
                )}
              >
                {step === 'CANCELLED' ? <X className="size-4" /> : done ? <Check className="size-4" /> : index + 1}
              </span>
              <span className={cx('max-w-18 text-center text-caption md:max-w-none', active || done ? 'font-medium text-fg' : 'text-fg-muted')}>{ORDER_STATUS[step].label}</span>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
