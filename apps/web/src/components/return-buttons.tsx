'use client';

import { useState, useTransition } from 'react';
import { changeReturnStatus } from '@/lib/return-actions';
import type { ReturnStatus } from '@/lib/types';
import { Button } from './ui';

const CARRIERS = ['Giao Hàng Nhanh', 'Giao Hàng Tiết Kiệm', 'Viettel Post', 'J&T Express', 'SPX Express'];
const box = 'h-10 rounded-sm border border-border bg-surface px-3 outline-none focus:border-brand';

// Bước theo luồng: seller chấp nhận/từ chối, nhận hàng, hoàn tiền; buyer nhập vận đơn gửi trả
const SELLER_STEPS: Partial<Record<ReturnStatus, [ReturnStatus, string][]>> = {
  REQUESTED: [
    ['REJECTED', 'Từ chối'],
    ['APPROVED', 'Chấp nhận'],
  ],
  SHIPPED_BACK: [['RECEIVED', 'Đã nhận hàng trả']],
  RECEIVED: [['REFUNDED', 'Đã hoàn tiền']],
};

export function ReturnButtons({ id, status, seller }: { id: string; status: ReturnStatus; seller?: boolean }) {
  const [error, setError] = useState<string>();
  const [form, setForm] = useState<'REJECTED' | 'SHIPPED_BACK'>();
  const [pending, startTransition] = useTransition();
  const steps = seller ? (SELLER_STEPS[status] ?? []) : status === 'APPROVED' ? [['SHIPPED_BACK', 'Nhập vận đơn gửi trả'] as [ReturnStatus, string]] : [];
  const next = seller ? `/seller/returns/${id}` : `/returns/${id}`;

  const change = (to: ReturnStatus, data?: FormData) => {
    if ((to === 'REJECTED' || to === 'SHIPPED_BACK') && !data) return setForm(to);
    const extra = data && Object.fromEntries([...data.entries()].map(([key, value]) => [key, String(value).trim()]));
    startTransition(async () => {
      const result = await changeReturnStatus(id, to, next, extra);
      setError(result.error);
      if (!result.error) setForm(undefined);
    });
  };

  if (form)
    return (
      <form action={(data) => change(form, data)} className="flex basis-full flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-end">
        {error && <span className="basis-full text-caption text-error">{error}</span>}
        {form === 'REJECTED' ? (
          <label className="flex flex-col gap-1 text-caption md:w-96">
            Lý do từ chối *
            <input name="rejectReason" required maxLength={500} className={box} />
          </label>
        ) : (
          <>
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
          </>
        )}
        <Button type="button" variant="ghost" className="h-10 border border-border" disabled={pending} onClick={() => setForm(undefined)}>
          Huỷ
        </Button>
        <Button type="submit" className="h-10" disabled={pending}>
          {pending ? 'Đang gửi...' : 'Xác nhận'}
        </Button>
      </form>
    );

  if (!steps.length) return null;
  return (
    <>
      {error && <span className="basis-full text-right text-caption text-error">{error}</span>}
      {steps.map(([to, label], index) => (
        <Button key={to} variant={index === steps.length - 1 ? 'primary' : 'ghost'} className="h-10 flex-1 border border-border md:flex-none" disabled={pending} onClick={() => change(to)}>
          {label}
        </Button>
      ))}
    </>
  );
}
