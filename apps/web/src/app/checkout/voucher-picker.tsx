'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { TicketPercent } from 'lucide-react';
import { formatPrice, voucherText } from '@/lib/format';
import type { AvailableVoucher } from '@/lib/types';
import { cx } from '@/components/ui';

// Figma 71:7766 / 71:7988: chọn / bỏ voucher cho 1 đơn (shop); lưu trên URL ?v=sellerId:CODE,... để server tính lại tổng
export function VoucherPicker({ sellerId, vouchers, selected }: { sellerId: string; vouchers: AvailableVoucher[]; selected?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const current = vouchers.find((v) => v.code === selected);

  const choose = (code: string) => {
    const next = new URLSearchParams(params);
    const pairs = (next.get('v') ?? '').split(',').filter((pair) => pair && !pair.startsWith(`${sellerId}:`));
    if (code) pairs.push(`${sellerId}:${code}`);
    if (pairs.length) next.set('v', pairs.join(','));
    else next.delete('v');
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };

  return (
    <div className={cx('flex flex-col gap-1 border-t border-border px-4 py-3 md:flex-row md:items-center md:gap-3 md:px-6', pending && 'opacity-60')}>
      <span className="flex shrink-0 items-center gap-2 text-fg-secondary">
        <TicketPercent className="size-5 text-brand" /> Voucher
      </span>
      {vouchers.length ? (
        <select
          value={selected ?? ''}
          disabled={pending}
          onChange={(e) => choose(e.target.value)}
          className="h-10 min-w-0 flex-1 rounded-sm border border-border bg-surface px-3"
        >
          <option value="">Không dùng voucher</option>
          {vouchers.map((voucher) => (
            <option key={voucher.id} value={voucher.code} disabled={!!voucher.error}>
              {voucher.sellerId ? '' : '[MarketHub] '}
              {voucher.code} · {voucherText(voucher)}
              {voucher.error ? ` — ${voucher.error}` : ''}
            </option>
          ))}
        </select>
      ) : (
        <span className="text-fg-muted">Không có voucher khả dụng</span>
      )}
      {current && !current.error && (
        <span className="shrink-0 text-success">-{formatPrice(current.discount + current.shippingDiscount)}</span>
      )}
      {current?.error && <span className="text-caption text-error">{current.error}</span>}
    </div>
  );
}
