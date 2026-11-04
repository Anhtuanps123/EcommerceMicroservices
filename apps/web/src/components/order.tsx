// Hiển thị đơn hàng dùng chung buyer / seller (Figma: Order Card, Status Step)
import { Fragment, type ReactNode } from 'react';
import { Check, Image as ImageIcon, Store, X } from 'lucide-react';
import { ORDER_STATUS, formatDateTime, formatPrice, orderCode } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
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
  <section className="flex flex-col gap-6 rounded-md bg-surface p-6">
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
    <section className="flex flex-col gap-3 rounded-md bg-surface p-6">
      <h2 className="text-h3">Thông tin đơn hàng</h2>
      {rows.map(([label, value]) => (
        <p key={label} className="flex">
          <span className="w-30 text-fg-secondary">{label}</span>
          <span>{value}</span>
        </p>
      ))}
    </section>
  );
}

// Bảng item snapshot + tổng (buyer: Tổng tiền, seller: Doanh thu đơn)
export function OrderItems({ order, totalLabel }: { order: Order; totalLabel: string }) {
  return (
    <section className="rounded-md bg-surface">
      <div className="grid grid-cols-[1fr_140px_100px_140px] gap-4 px-6 py-4 text-fg-secondary">
        <span>Sản phẩm</span>
        <span className="text-right">Đơn giá</span>
        <span className="text-center">Số lượng</span>
        <span className="text-right">Thành tiền</span>
      </div>
      {order.items.map((item) => (
        <div key={item.id} className="grid grid-cols-[1fr_140px_100px_140px] items-center gap-4 border-t border-border px-6 py-3">
          <div className="flex items-center gap-4">
            <ItemThumb />
            <span className="line-clamp-2">{item.name}</span>
          </div>
          <span className="text-right text-fg-secondary">{formatPrice(item.price)}</span>
          <span className="text-center text-fg-secondary">x{item.quantity}</span>
          <span className="text-right font-semibold">{formatPrice(Number(item.price) * item.quantity)}</span>
        </div>
      ))}
      <p className="flex items-center justify-end gap-4 border-t border-border px-6 py-4">
        {totalLabel}: <span className="text-price-lg text-brand">{formatPrice(order.total)}</span>
      </p>
    </section>
  );
}

// party: dòng người bán (buyer xem) / người mua (seller xem); actions: nút ở footer
export function OrderCard({
  order,
  party,
  actions,
  totalLabel = 'Tổng tiền',
}: {
  order: Order;
  party: ReactNode;
  actions: ReactNode;
  totalLabel?: string;
}) {
  return (
    <section className="rounded-md bg-surface">
      <div className="flex items-center gap-2 px-6 py-4 font-medium">
        <Store className="size-5" />
        <span className="flex-1">{party}</span>
        <span className="text-caption font-normal text-fg-muted">
          Đơn {orderCode(order.id)} · {formatDateTime(order.createdAt)}
        </span>
        <StatusBadge status={order.status} />
      </div>
      {order.items.map((item) => (
        <div key={item.id} className="flex items-center gap-4 border-t border-border px-6 py-3">
          <ItemThumb />
          <div className="flex-1">
            <p className="line-clamp-2">{item.name}</p>
            <p className="text-caption text-fg-muted">x{item.quantity}</p>
          </div>
          <span>{formatPrice(item.price)}</span>
        </div>
      ))}
      <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
        {totalLabel}: <span className="text-price text-brand">{formatPrice(order.total)}</span>
        {actions}
      </div>
    </section>
  );
}

const STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED'];

// PENDING → CONFIRMED → SHIPPING → DELIVERED; CANCELLED: Chờ xác nhận → Đã huỷ (không biết huỷ ở bước nào, backend không lưu lịch sử)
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
            {index > 0 && <div className={cx('mt-4 h-0.5 flex-1', index <= current && step !== 'CANCELLED' ? 'bg-brand' : 'bg-border')} />}
            <div className="flex w-30 flex-col items-center gap-2">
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
              <span className={cx('text-caption', active || done ? 'font-medium text-fg' : 'text-fg-muted')}>{ORDER_STATUS[step].label}</span>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
