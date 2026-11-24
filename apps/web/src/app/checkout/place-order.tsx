'use client';

import Link from 'next/link';
import { type ReactNode, useState, useTransition } from 'react';
import { placeOrder } from '@/lib/order-actions';
import { StickyBar } from '@/components/sticky-bar';
import { Button, buttonClass, cx } from '@/components/ui';
import type { Address } from '@/lib/types';
import { AddressSection } from './address-section';

// children: danh sách đơn theo seller (server render); lỗi đặt hàng hiện phía trên danh sách
// Địa chỉ: mặc định chọn địa chỉ mặc định; chưa có địa chỉ → khoá nút đặt hàng
export function PlaceOrder({
  total,
  breakdown,
  summary,
  addresses,
  payment,
  children,
}: {
  total: string;
  breakdown: string;
  summary: string;
  addresses: Address[];
  payment: ReactNode;
  children: ReactNode;
}) {
  const [error, setError] = useState<{ title: string; message: string }>();
  const [addressId, setAddressId] = useState<string>();
  const [pending, startTransition] = useTransition();
  // 1 id / lần mở Checkout: bấm lại sau lỗi mạng → backend trả đơn đã tạo, không đặt trùng
  const [checkoutId] = useState(() => crypto.randomUUID());
  const address = addresses.find((item) => item.id === addressId) ?? addresses.find((item) => item.isDefault) ?? addresses[0];

  const submit = () =>
    startTransition(async () => {
      if (address) setError(await placeOrder(address.id, checkoutId));
    });

  const note = (
    <p className={cx('text-caption', address ? 'text-fg-muted' : 'text-error')}>
      {address ? 'Thanh toán khi nhận hàng (COD). Mỗi người bán 1 đơn, phí vận chuyển tính theo từng đơn.' : 'Vui lòng thêm địa chỉ nhận hàng trước khi đặt hàng.'}
    </p>
  );
  const buttons = (className: string) => (
    <>
      <Link href="/cart" className={buttonClass('ghost', cx('h-12 border border-border', className))}>
        Quay lại giỏ hàng
      </Link>
      <Button className={cx('h-12', className)} disabled={pending || !address} onClick={submit}>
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
      <AddressSection addresses={addresses} selected={address} onSelect={setAddressId} />
      {children}
      {payment}
      {/* Summary Bar: tablet dọc (nút căn phải), desktop ngang, mobile dính đáy */}
      <section className="hidden flex-col gap-4 rounded-md bg-surface px-6 py-5 md:flex lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-fg-secondary">{breakdown}</p>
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
