'use client';

import { useState, useTransition } from 'react';
import { changeOrderStatus } from '@/lib/order-actions';
import type { OrderStatus } from '@/lib/types';
import { Button, cx } from './ui';

const CARRIERS = ['Giao Hàng Nhanh', 'Giao Hàng Tiết Kiệm', 'Viettel Post', 'J&T Express', 'SPX Express'];
const box = 'h-10 rounded-sm border border-border bg-surface px-3 outline-none focus:border-brand';

// Nút theo luồng trạng thái (Figma: Order Card footer); buyer chỉ huỷ khi PENDING
// < md: nút chính full width lên đầu, nút phụ chia đều hàng dưới (cha flex-wrap)
const SELLER_STEPS: Partial<Record<OrderStatus, [OrderStatus, string][]>> = {
  PENDING: [
    ['CANCELLED', 'Huỷ đơn'],
    ['CONFIRMED', 'Xác nhận đơn'],
  ],
  CONFIRMED: [
    ['CANCELLED', 'Huỷ đơn'],
    ['SHIPPING', 'Bắt đầu giao'],
  ],
  SHIPPING: [['DELIVERED', 'Đã giao hàng']],
};

// unpaid: đơn online chưa thanh toán → seller chưa xác nhận được (chỉ huỷ)
export function OrderButtons({ orderId, status, seller, unpaid }: { orderId: string; status: OrderStatus; seller?: boolean; unpaid?: boolean }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [shipping, setShipping] = useState(false);
  const steps = seller ? (SELLER_STEPS[status] ?? []).filter(([next]) => !(unpaid && next === 'CONFIRMED')) : status === 'PENDING' ? [['CANCELLED', 'Huỷ đơn'] as [OrderStatus, string]] : [];

  const change = (next: OrderStatus, form?: FormData) => {
    if (next === 'CANCELLED' && !confirm('Huỷ đơn hàng này?')) return;
    // Bắt đầu giao: mở form nhập vận đơn trước
    if (next === 'SHIPPING' && !form) return setShipping(true);
    const shippingInfo = form && {
      carrier: String(form.get('carrier')),
      trackingCode: String(form.get('trackingCode')).trim(),
      estimatedDelivery: String(form.get('estimatedDelivery')) || undefined,
    };
    startTransition(async () => {
      const { error } = await changeOrderStatus(orderId, next, seller ? `/seller/orders/${orderId}` : `/orders/${orderId}`, shippingInfo);
      setError(error);
      if (!error) setShipping(false);
    });
  };

  if (shipping)
    return (
      <form action={(form) => change('SHIPPING', form)} className="flex basis-full flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-end">
        {error && <span className="basis-full text-caption text-error">{error}</span>}
        <label className="flex flex-col gap-1 text-caption">
          Đơn vị vận chuyển *
          <select name="carrier" required className={box}>
            {CARRIERS.map((carrier) => (
              <option key={carrier}>{carrier}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-caption">
          Mã vận đơn *
          <input name="trackingCode" required maxLength={100} className={box} />
        </label>
        <label className="flex flex-col gap-1 text-caption">
          Ngày giao dự kiến
          <input name="estimatedDelivery" type="date" min={new Date().toISOString().slice(0, 10)} className={box} />
        </label>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" className={cx('h-10 border border-border')} disabled={pending} onClick={() => setShipping(false)}>
            Huỷ
          </Button>
          <Button className="h-10 md:w-35" disabled={pending}>
            {pending ? 'Đang lưu...' : 'Xác nhận giao'}
          </Button>
        </div>
      </form>
    );

  return (
    <>
      {error && <span className="basis-full text-caption text-error md:basis-auto">{error}</span>}
      {seller && unpaid && <span className="text-caption text-warning">Chờ người mua thanh toán online</span>}
      {steps.map(([next, label]) =>
        next === 'CANCELLED' ? (
          <Button key={next} variant="secondary" className="h-10 flex-1 bg-brand-subtle md:w-30 md:flex-none" disabled={pending} onClick={() => change(next)}>
            {label}
          </Button>
        ) : (
          <Button key={next} className="h-10 w-full max-md:order-first md:w-35" disabled={pending} onClick={() => change(next)}>
            {label}
          </Button>
        ),
      )}
    </>
  );
}
