'use client';

import { useState, useTransition } from 'react';
import { changeOrderStatus } from '@/lib/order-actions';
import type { OrderStatus } from '@/lib/types';
import { Button } from './ui';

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

export function OrderButtons({ orderId, status, seller }: { orderId: string; status: OrderStatus; seller?: boolean }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const steps = seller ? (SELLER_STEPS[status] ?? []) : status === 'PENDING' ? [['CANCELLED', 'Huỷ đơn'] as [OrderStatus, string]] : [];

  const change = (next: OrderStatus) => {
    if (next === 'CANCELLED' && !confirm('Huỷ đơn hàng này?')) return;
    startTransition(async () =>
      setError((await changeOrderStatus(orderId, next, seller ? `/seller/orders/${orderId}` : `/orders/${orderId}`)).error),
    );
  };

  return (
    <>
      {error && <span className="basis-full text-caption text-error md:basis-auto">{error}</span>}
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
