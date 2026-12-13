// Hiển thị đơn hàng dùng chung buyer / seller (Figma: Order Card, Status Step)
import { Fragment, type ReactNode } from 'react';
import { Check, Image as ImageIcon, Store, X } from 'lucide-react';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, awaitingPayment, formatDateTime, formatPrice, orderCode, paymentDeadline } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { ReviewButton } from './review-form';
import { Stars } from './stars';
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

// Bảng item snapshot + tổng (buyer: Tổng tiền, seller: Doanh thu đơn); < md: dòng "đơn giá ×SL … thành tiền"
// reviewable: buyer xem đơn DELIVERED → nút Đánh giá / sao đã đánh giá
export function OrderItems({ order, totalLabel, reviewable }: { order: Order; totalLabel: string; reviewable?: boolean }) {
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
            <span className="min-w-0">
              <span className="line-clamp-2">{item.name}</span>
              {item.variantLabel && <span className="text-caption text-fg-muted">Phân loại: {item.variantLabel}</span>}
              {reviewable && order.status === 'DELIVERED' && (
                <span className="mt-1 flex items-center gap-2">
                  {item.review ? (
                    <>
                      <Stars rating={item.review.rating} />
                      <span className="text-caption text-fg-muted">Đã đánh giá</span>
                    </>
                  ) : (
                    <ReviewButton item={item} />
                  )}
                </span>
              )}
            </span>
            <div className="flex items-center gap-2 md:contents">
              <span className="text-fg-secondary md:text-right">{formatPrice(item.price)}</span>
              <span className="text-fg-secondary md:text-center">x{item.quantity}</span>
              <span className="ml-auto font-semibold md:ml-0 md:text-right">{formatPrice(Number(item.price) * item.quantity)}</span>
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-col items-end gap-1 border-t border-border px-4 py-4 md:px-6">
        <p className="text-fg-secondary">Tạm tính: {formatPrice(order.subtotal)}</p>
        <p className="text-fg-secondary">Phí vận chuyển: {Number(order.shippingFee) ? formatPrice(order.shippingFee) : 'Miễn phí'}</p>
        {order.voucherCode && (
          <p className="text-success">
            Voucher {order.voucherCode}: -{formatPrice(Number(order.discount) + Number(order.shippingDiscount))}
          </p>
        )}
        <p className="flex items-center gap-4">
          {totalLabel}: <span className="text-price-lg text-brand">{formatPrice(order.total)}</span>
        </p>
      </div>
    </section>
  );
}

// Figma 71:6517 / 71:6693: thanh toán (COD / VNPay / MoMo) + vận đơn + lịch sử trạng thái
export function OrderTracking({ order }: { order: Order }) {
  return (
    <section className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
      <h2 className="text-h3">Vận chuyển & thanh toán</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <p className="flex flex-col">
          <span className="text-fg-secondary">Thanh toán</span>
          <span>
            {PAYMENT_METHOD[order.paymentMethod]} · <span className={order.paymentStatus === 'PAID' ? 'text-success' : undefined}>{PAYMENT_STATUS[order.paymentStatus]}</span>
          </span>
          {awaitingPayment(order) && <span className="text-caption text-warning">Thanh toán trước {formatDateTime(paymentDeadline(order).toISOString())}, quá hạn đơn tự huỷ</span>}
        </p>
        <p className="flex flex-col">
          <span className="text-fg-secondary">Vận đơn</span>
          {order.trackingCode ? (
            <span>
              {order.carrier} · <span className="font-medium">{order.trackingCode}</span>
              {order.estimatedDelivery && ` · Dự kiến ${new Date(order.estimatedDelivery).toLocaleDateString('vi-VN')}`}
            </span>
          ) : (
            <span className="text-fg-muted">Chưa có (người bán nhập khi bắt đầu giao)</span>
          )}
        </p>
      </div>
      {!!order.history?.length && (
        <ol className="flex flex-col gap-3 border-l-2 border-border pl-4">
          {[...order.history].reverse().map((entry, i) => (
            <li key={entry.id} className="relative">
              <span className={cx('absolute top-1.5 -left-5.5 size-2.5 rounded-full', i === 0 ? 'bg-brand' : 'bg-border')} />
              <p className={i === 0 ? 'font-medium' : 'text-fg-secondary'}>{ORDER_STATUS[entry.status].label}</p>
              <p className="text-caption text-fg-muted">{formatDateTime(entry.createdAt)}</p>
            </li>
          ))}
        </ol>
      )}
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
            <p className="text-caption text-fg-muted">{item.variantLabel && `Phân loại: ${item.variantLabel} · `}x{item.quantity}</p>
          </div>
          <span className="shrink-0">{formatPrice(item.price)}</span>
        </div>
      ))}
      {/* < md: tổng tiền trên, nút chia đều full width */}
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 md:flex-row md:items-center md:justify-end md:px-6 md:py-4">
        <p className="flex items-center justify-end gap-3">
          {totalLabel}: <span className="text-price text-brand">{formatPrice(order.total)}</span>
        </p>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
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
