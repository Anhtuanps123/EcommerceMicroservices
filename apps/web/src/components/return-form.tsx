'use client';

import { useState, useTransition } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { createReturn } from '@/lib/return-actions';
import { formatPrice, RETURN_REASONS } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Banner, Button, buttonClass, Field, QuantityStepper } from './ui';

const box = 'w-full rounded-sm border border-border bg-surface px-3 py-2 outline-none focus:border-brand';

// Figma 71:8628: buyer chọn item + số lượng, lý do, mô tả, ảnh, tài khoản nhận hoàn
export function ReturnButton({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => Object.fromEntries(order.items.map((item) => [item.id, item.quantity])));
  const [checked, setChecked] = useState<Record<string, boolean>>(() => Object.fromEntries(order.items.map((item) => [item.id, true])));
  const [files, setFiles] = useState<Array<{ file: File; url: string }>>([]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const selected = order.items.filter((item) => checked[item.id]);
  const itemsTotal = selected.reduce((sum, item) => sum + Number(item.price) * quantities[item.id], 0);
  const subtotal = Number(order.subtotal);
  const paidRatio = subtotal > 0 ? 1 - Number(order.discount) / subtotal : 1;
  const refund = Math.min(Math.floor(itemsTotal * paidRatio + 1e-9), Number(order.total));

  const addFiles = (list: FileList | null) => {
    const next = Array.from(list ?? []);
    if (files.length + next.length > 5) return setError('Tối đa 5 ảnh.');
    if (next.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024))
      return setError('Chỉ nhận JPG/PNG/WebP, tối đa 5MB mỗi ảnh.');
    setError(undefined);
    setFiles((current) => [...current, ...next.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const submit = (form: FormData) => {
    if (!selected.length) return setError('Chọn ít nhất 1 sản phẩm.');
    form.set('orderId', order.id);
    form.set('items', JSON.stringify(selected.map((item) => ({ orderItemId: item.id, quantity: quantities[item.id] }))));
    files.forEach((item) => form.append('files', item.file));
    startTransition(async () => {
      const result = await createReturn(`/orders/${order.id}`, form);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <>
      <Button variant="secondary" className="h-10 flex-1 md:flex-none" onClick={() => (setError(undefined), setOpen(true))}>
        Trả hàng / Hoàn tiền
      </Button>
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => !pending && setOpen(false)}>
          <form
            action={submit}
            className="flex max-h-full w-full max-w-140 flex-col gap-4 overflow-y-auto rounded-md bg-surface p-6 shadow-popover"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-h3">Yêu cầu trả hàng / hoàn tiền</h2>
            {error && <Banner tone="error">{error}</Banner>}

            <div className="flex flex-col gap-2">
              <span className="font-medium">Sản phẩm muốn trả</span>
              {order.items.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-sm border border-border p-3">
                  <input
                    type="checkbox"
                    aria-label={`Chọn ${item.name}`}
                    checked={checked[item.id]}
                    onChange={(event) => setChecked((current) => ({ ...current, [item.id]: event.target.checked }))}
                    className="size-4 accent-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1">{item.name}</span>
                    <span className="text-caption text-fg-muted">
                      {item.variantLabel && `${item.variantLabel} · `}
                      {formatPrice(item.price)} · đã mua {item.quantity}
                    </span>
                  </span>
                  {checked[item.id] && (
                    <QuantityStepper value={quantities[item.id]} max={item.quantity} onChange={(value) => setQuantities((current) => ({ ...current, [item.id]: value }))} />
                  )}
                </div>
              ))}
              <p className="text-right">
                Số tiền hoàn dự kiến: <span className="text-price text-brand">{formatPrice(refund)}</span>
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-medium">Lý do *</span>
              <select name="reason" required className={box}>
                {RETURN_REASONS.map((reason) => (
                  <option key={reason}>{reason}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-medium">Mô tả</span>
              <textarea name="description" maxLength={1000} rows={3} placeholder="Mô tả tình trạng sản phẩm" className={box} />
            </label>

            <div className="flex flex-col gap-2">
              <span className="font-medium">Ảnh bằng chứng (tối đa 5 ảnh, JPG/PNG/WebP ≤ 5MB)</span>
              <label className={buttonClass('secondary', 'h-10 w-fit cursor-pointer')}>
                <ImagePlus className="size-4" /> Thêm ảnh
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => addFiles(event.target.files)} />
              </label>
              {!!files.length && (
                <div className="flex flex-wrap gap-2">
                  {files.map((item, index) => (
                    <div key={item.url} className="relative size-20 overflow-hidden rounded-sm bg-page">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                      <img src={item.url} alt={`Ảnh ${index + 1}`} className="size-full object-cover" />
                      <button
                        type="button"
                        aria-label="Xoá ảnh"
                        className="absolute top-1 right-1 rounded bg-black/60 p-1 text-white"
                        onClick={() => setFiles((current) => (URL.revokeObjectURL(current[index].url), current.filter((_, i) => i !== index)))}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 font-medium">Tài khoản nhận hoàn tiền</legend>
              <Field label="Ngân hàng *" name="bankName" required maxLength={100} placeholder="Vietcombank" />
              <Field label="Số tài khoản *" name="bankAccount" required minLength={4} maxLength={30} inputMode="numeric" />
              <Field label="Chủ tài khoản *" name="accountHolder" required maxLength={100} />
            </fieldset>

            <div className="flex justify-end gap-3 *:h-10 *:flex-1 md:*:flex-none">
              <Button type="button" variant="ghost" className="border border-border" disabled={pending} onClick={() => setOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
