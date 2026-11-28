'use client';

import { useState, useTransition } from 'react';
import { Plus, TicketPercent } from 'lucide-react';
import { formatDateTime, formatPrice, voucherText } from '@/lib/format';
import type { Voucher } from '@/lib/types';
import { deleteVoucher, saveVoucher, type VoucherInput } from '@/lib/voucher-actions';
import { Badge, Banner, Button, EmptyState, Field, cx } from '@/components/ui';

const TYPES = [
  ['AMOUNT', 'Giảm số tiền'],
  ['PERCENT', 'Giảm theo %'],
  ['FREESHIP', 'Giảm phí vận chuyển'],
] as const;

// datetime-local cần "YYYY-MM-DDTHH:mm" giờ địa phương
const localInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function status(voucher: Voucher) {
  const now = Date.now();
  if (new Date(voucher.startsAt).getTime() > now) return <Badge tone="info">Sắp diễn ra</Badge>;
  if (new Date(voucher.endsAt).getTime() < now) return <Badge>Đã kết thúc</Badge>;
  if (voucher.usedCount >= voucher.usageLimit) return <Badge tone="warning">Hết lượt</Badge>;
  return <Badge tone="success">Đang chạy</Badge>;
}

// Figma seller 71:9249 (danh sách) / 71:9466 (form)
export function VoucherManager({ vouchers, platform }: { vouchers: Voucher[]; platform: boolean }) {
  const [editing, setEditing] = useState<Voucher | 'new' | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const remove = (voucher: Voucher) => {
    if (!confirm(`Xoá voucher ${voucher.code}?`)) return;
    startTransition(async () => setError((await deleteVoucher(voucher.id)).error));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-h1">{platform ? 'Voucher MarketHub' : 'Voucher của shop'}</h1>
          {platform && <p className="text-caption text-fg-muted">Áp dụng cho mọi shop, mỗi người mua dùng 1 lần.</p>}
        </div>
        {!editing && (
          <Button className="h-10 shrink-0" onClick={() => setEditing('new')}>
            <Plus className="size-5" /> Tạo voucher
          </Button>
        )}
      </div>
      {error && <Banner tone="error">{error}</Banner>}
      {editing && <VoucherForm voucher={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}

      {!vouchers.length ? (
        <div className="rounded-md bg-surface">
          <EmptyState icon={TicketPercent} title="Chưa có voucher" description="Tạo voucher để thu hút người mua." />
        </div>
      ) : (
        <section className="flex flex-col rounded-md bg-surface">
          {vouchers.map((voucher) => (
            <div key={voucher.id} className={cx('flex flex-col gap-2 border-t border-border px-4 py-4 first:border-t-0 md:flex-row md:items-center md:gap-4 md:px-6', pending && 'opacity-60')}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-brand">{voucher.code}</span>
                  {status(voucher)}
                </p>
                <p>
                  {voucherText(voucher)}
                  {Number(voucher.minOrder) > 0 && ` · Đơn tối thiểu ${formatPrice(voucher.minOrder)}`}
                </p>
                <p className="text-caption text-fg-muted">
                  {formatDateTime(voucher.startsAt)} – {formatDateTime(voucher.endsAt)} · Đã dùng {voucher.usedCount}/{voucher.usageLimit}
                </p>
              </div>
              <div className="flex gap-4">
                <button className="text-brand hover:underline" onClick={() => setEditing(voucher)} disabled={pending}>
                  Sửa
                </button>
                <button className="text-fg-secondary hover:text-error" onClick={() => remove(voucher)} disabled={pending}>
                  Xoá
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function VoucherForm({ voucher, onDone }: { voucher?: Voucher; onDone: () => void }) {
  const [type, setType] = useState<VoucherInput['type']>(voucher?.type ?? 'AMOUNT');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const used = !!voucher?.usedCount;

  const submit = (form: FormData) => {
    const num = (key: string) => Number(String(form.get(key) ?? '').trim());
    const value: VoucherInput = {
      code: String(form.get('code')).trim().toUpperCase(),
      type,
      value: num('value'),
      maxDiscount: type === 'PERCENT' && String(form.get('maxDiscount')).trim() ? num('maxDiscount') : null,
      minOrder: num('minOrder') || 0,
      startsAt: new Date(String(form.get('startsAt'))).toISOString(),
      endsAt: new Date(String(form.get('endsAt'))).toISOString(),
      usageLimit: num('usageLimit'),
    };
    if (!/^[A-Z0-9_-]{4,20}$/.test(value.code)) return setError('Mã chỉ gồm chữ in hoa, số, "-" hoặc "_", 4–20 ký tự.');
    if (!(value.value > 0) || (type === 'PERCENT' && value.value > 100)) return setError(type === 'PERCENT' ? 'Phần trăm giảm từ 1 đến 100.' : 'Giá trị giảm phải lớn hơn 0.');
    if (!Number.isInteger(value.usageLimit) || value.usageLimit < 1) return setError('Số lượt là số nguyên ≥ 1.');
    if (value.endsAt <= value.startsAt) return setError('Thời gian kết thúc phải sau thời gian bắt đầu.');
    startTransition(async () => {
      const result = await saveVoucher(value, voucher?.id);
      if (result.error) return setError(result.error);
      onDone();
    });
  };

  const now = new Date();
  return (
    <form action={submit} className="grid gap-4 rounded-md bg-surface p-4 md:grid-cols-2 md:p-6">
      <h2 className="text-h3 md:col-span-2">{voucher ? `Sửa voucher ${voucher.code}` : 'Tạo voucher'}</h2>
      {error && (
        <div className="md:col-span-2">
          <Banner tone="error">{error}</Banner>
        </div>
      )}
      {used && <p className="text-caption text-warning md:col-span-2">Voucher đã có người dùng: không đổi được mã, loại và giá trị giảm.</p>}
      <Field label="Mã voucher *" name="code" defaultValue={voucher?.code} placeholder="VD: SALE50K" readOnly={used} className="uppercase" />
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Loại *</span>
        <select value={type} disabled={used} onChange={(e) => setType(e.target.value as VoucherInput['type'])} className="h-10 rounded-sm border border-border bg-surface px-3">
          {TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Field
        label={type === 'PERCENT' ? 'Phần trăm giảm (%) *' : type === 'FREESHIP' ? 'Giảm phí ship tối đa (₫) *' : 'Số tiền giảm (₫) *'}
        name="value"
        inputMode="decimal"
        defaultValue={voucher ? Number(voucher.value) : ''}
        readOnly={used}
      />
      {type === 'PERCENT' ? (
        <Field label="Giảm tối đa (₫)" name="maxDiscount" inputMode="decimal" defaultValue={voucher?.maxDiscount ? Number(voucher.maxDiscount) : ''} hint="Bỏ trống = không giới hạn" />
      ) : (
        <span className="hidden md:block" />
      )}
      <Field label="Đơn tối thiểu (₫)" name="minOrder" inputMode="decimal" defaultValue={voucher ? Number(voucher.minOrder) : 0} />
      <Field label="Tổng số lượt *" name="usageLimit" inputMode="numeric" defaultValue={voucher?.usageLimit ?? 100} hint="Mỗi người mua dùng tối đa 1 lần" />
      <Field label="Bắt đầu *" name="startsAt" type="datetime-local" defaultValue={localInput(voucher ? new Date(voucher.startsAt) : now)} />
      <Field label="Kết thúc *" name="endsAt" type="datetime-local" defaultValue={localInput(voucher ? new Date(voucher.endsAt) : new Date(now.getTime() + 7 * 86_400_000))} />
      <div className="flex justify-end gap-3 md:col-span-2">
        <Button type="button" variant="ghost" className="h-10 border border-border" onClick={onDone} disabled={pending}>
          Huỷ
        </Button>
        <Button className="h-10 md:w-40" disabled={pending}>
          {pending ? 'Đang lưu...' : 'Lưu voucher'}
        </Button>
      </div>
    </form>
  );
}
