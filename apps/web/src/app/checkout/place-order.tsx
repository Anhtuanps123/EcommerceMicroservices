'use client';

import Link from 'next/link';
import { type ReactNode, useState, useTransition } from 'react';
import { placeOrder } from '@/lib/order-actions';
import { StickyBar } from '@/components/sticky-bar';
import { Button, buttonClass, cx } from '@/components/ui';

// children: danh sách đơn theo seller (server render); lỗi đặt hàng hiện phía trên danh sách
export function PlaceOrder({ total, summary, children }: { total: string; summary: string; children: ReactNode }) {
  const [error, setError] = useState<{ title: string; message: string }>();
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      setError(await placeOrder());
    });

  const note = <p className="text-caption text-fg-muted">Đơn được tạo ở trạng thái Chờ xác nhận, mỗi người bán 1 đơn.</p>;
  const buttons = (className: string) => (
    <>
      <Link href="/cart" className={buttonClass('ghost', cx('h-12 border border-border', className))}>
        Quay lại giỏ hàng
      </Link>
      <Button className={cx('h-12', className)} disabled={pending} onClick={submit}>
        {pending ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng'}
      </Button>
    </>
  );

  return (
    <>
      {error && (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-error bg-error-subtle px-4 py-3 md:flex-row md:items-center md:gap-4 md:px-6">
          <div className="md:flex-1">
            <p className="font-semibold text-error">{error.title}</p>
            <p>{error.message}</p>
          </div>
          <Link href="/cart" className="font-semibold text-error hover:underline">
            Về giỏ hàng ›
          </Link>
        </div>
      )}
      {children}
      {/* Summary Bar: tablet dọc (nút căn phải), desktop ngang, mobile dính đáy */}
      <section className="hidden flex-col gap-4 rounded-md bg-surface px-6 py-5 md:flex lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-1">
          <p className="flex items-center gap-3">
            Tổng thanh toán ({summary}):
            <span className="text-price-lg text-brand">{total}</span>
          </p>
          {note}
        </div>
        <div className="flex justify-end gap-4">{buttons('w-50 lg:w-55')}</div>
      </section>
      <StickyBar spacer="h-39">
        <p className="flex items-center justify-between gap-3">
          <span className="text-caption text-fg-secondary">Tổng ({summary})</span>
          <span className="text-price-lg text-brand">{total}</span>
        </p>
        {note}
        <div className="mt-2 flex gap-3">{buttons('flex-1 px-2')}</div>
      </StickyBar>
    </>
  );
}
