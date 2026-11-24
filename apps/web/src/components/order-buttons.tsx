'use client';

import { useState, useTransition } from 'react';
import { changeOrderStatus } from '@/lib/order-actions';
import { CARRIERS, orderCode } from '@/lib/format';
import type { Carrier, OrderStatus } from '@/lib/types';
import { Button, Field, Modal } from './ui';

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

type Shipping = Parameters<typeof changeOrderStatus>[3];

export function OrderButtons({ orderId, status, seller }: { orderId: string; status: OrderStatus; seller?: boolean }) {
  const [error, setError] = useState<string>();
  const [shipping, setShipping] = useState(false);
  const [pending, startTransition] = useTransition();
  const steps = seller ? (SELLER_STEPS[status] ?? []) : status === 'PENDING' ? [['CANCELLED', 'Huỷ đơn'] as [OrderStatus, string]] : [];

  const change = (next: OrderStatus, info?: Shipping) =>
    startTransition(async () => {
      const result = await changeOrderStatus(orderId, next, seller ? `/seller/orders/${orderId}` : `/orders/${orderId}`, info);
      setError(result.error);
      if (!result.error) setShipping(false);
    });
  const click = (next: OrderStatus) => {
    if (next === 'SHIPPING') return setShipping(true);
    if (next === 'CANCELLED' && !confirm('Huỷ đơn hàng này?')) return;
    change(next);
  };

  return (
    <>
      {error && !shipping && <span className="basis-full text-caption text-error md:basis-auto">{error}</span>}
      {steps.map(([next, label]) =>
        next === 'CANCELLED' ? (
          <Button key={next} variant="secondary" className="h-10 flex-1 bg-brand-subtle md:w-30 md:flex-none" disabled={pending} onClick={() => click(next)}>
            {label}
          </Button>
        ) : (
          <Button key={next} className="h-10 w-full max-md:order-first md:w-35" disabled={pending} onClick={() => click(next)}>
            {label}
          </Button>
        ),
      )}
      {shipping && (
        <StartShipping orderId={orderId} pending={pending} error={error} onClose={() => (setShipping(false), setError(undefined))} onSubmit={(info) => change('SHIPPING', info)} />
      )}
    </>
  );
}

// Figma 4.13: Seller — Start Shipping (modal 520)
function StartShipping({
  orderId,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  orderId: string;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (info: NonNullable<Shipping>) => void;
}) {
  const submit = (form: FormData) =>
    onSubmit({
      carrier: form.get('carrier') as Carrier,
      trackingCode: String(form.get('trackingCode')).trim(),
      estimatedDelivery: (form.get('estimatedDelivery') as string) || undefined,
    });

  return (
    <Modal onClose={onClose} className="max-w-130 p-6">
      <form action={submit} className="flex flex-col gap-4">
        <h2 className="text-h2">Bắt đầu giao đơn {orderCode(orderId)}</h2>
        <label className="flex flex-col gap-1.5">
          <span className="font-medium">Đơn vị vận chuyển *</span>
          <select name="carrier" required className="h-10 rounded-sm border border-border bg-surface px-3 outline-none focus:border-brand">
            {Object.entries(CARRIERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Field label="Mã vận đơn *" name="trackingCode" required pattern="[A-Za-z0-9\-]{4,40}" title="4–40 ký tự chữ, số hoặc dấu -" placeholder="VD: GHN123456VN" />
        <Field label="Ngày giao dự kiến" name="estimatedDelivery" type="date" min={new Date().toISOString().slice(0, 10)} hint="Để trống: 5 ngày kể từ ngày đặt" />
        <p className="rounded-md bg-info-subtle px-3 py-2.5 text-caption text-info">Người mua sẽ nhận thông báo kèm mã vận đơn.</p>
        {error && <p className="text-caption text-error">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" className="h-11 border border-border" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" className="h-11" disabled={pending}>
            {pending ? 'Đang lưu...' : 'Xác nhận giao hàng'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
