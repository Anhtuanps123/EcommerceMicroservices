'use client';

import { useState, useTransition } from 'react';
import { changeOrderStatus } from '@/lib/order-actions';
import type { OrderStatus } from '@/lib/types';
import { Button } from './ui';

// Nút theo luồng trạng thái (Figma: Order Card footer); buyer chỉ huỷ khi PENDING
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
      {error && <span className="text-caption text-error">{error}</span>}
      {steps.map(([next, label]) =>
        next === 'CANCELLED' ? (
          <Button key={next} variant="secondary" className="h-10 w-30 bg-brand-subtle" disabled={pending} onClick={() => change(next)}>
            {label}
          </Button>
        ) : (
          <Button key={next} className="h-10 w-35" disabled={pending} onClick={() => change(next)}>
            {label}
          </Button>
        ),
      )}
    </>
  );
}
