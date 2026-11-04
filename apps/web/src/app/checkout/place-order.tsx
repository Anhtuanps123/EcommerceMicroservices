'use client';

import Link from 'next/link';
import { type ReactNode, useState, useTransition } from 'react';
import { placeOrder } from '@/lib/order-actions';
import { Button, buttonClass } from '@/components/ui';

// children: danh sách đơn theo seller (server render); lỗi đặt hàng hiện phía trên danh sách
export function PlaceOrder({ total, summary, children }: { total: string; summary: string; children: ReactNode }) {
  const [error, setError] = useState<{ title: string; message: string }>();
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      setError(await placeOrder());
    });

  return (
    <>
      {error && (
        <div role="alert" className="flex items-center gap-4 rounded-md border border-error bg-error-subtle px-6 py-3">
          <div className="flex-1">
            <p className="font-semibold text-error">{error.title}</p>
            <p>{error.message}</p>
          </div>
          <Link href="/cart" className="font-semibold text-error hover:underline">
            Về giỏ hàng ›
          </Link>
        </div>
      )}
      {children}
      <section className="flex items-center gap-4 rounded-md bg-surface px-6 py-5">
        <div className="flex flex-1 flex-col gap-1">
          <p className="flex items-center gap-3">
            Tổng thanh toán ({summary}):
            <span className="text-price-lg text-brand">{total}</span>
          </p>
          <p className="text-caption text-fg-muted">Đơn được tạo ở trạng thái Chờ xác nhận, mỗi người bán 1 đơn.</p>
        </div>
        <Link href="/cart" className={buttonClass('ghost', 'h-12 w-45 border border-border')}>
          Quay lại giỏ hàng
        </Link>
        <Button className="h-12 w-55" disabled={pending} onClick={submit}>
          {pending ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng'}
        </Button>
      </section>
    </>
  );
}
