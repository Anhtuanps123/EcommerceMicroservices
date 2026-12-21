'use client';

import Link from 'next/link';
import { type ReactNode, useRef, useState, useTransition } from 'react';
import { placeOrder, saveAddress, deleteAddress } from '@/lib/order-actions';
import type { Address, BuyNow, PaymentMethod } from '@/lib/types';
import { PAYMENT_METHOD } from '@/lib/format';
import { PAYMENT_TIMEOUT_MINUTES } from '@ecommerce/shared';
import { StickyBar } from '@/components/sticky-bar';
import { Button, Field, buttonClass, cx } from '@/components/ui';
import { getCurrentAddress } from '@/lib/current-location';

// children: danh sách đơn theo seller (server render); lỗi đặt hàng hiện phía trên danh sách
// buyNow: Mua ngay (đặt thẳng 1 sp, giỏ giữ nguyên); không có → đặt các item đã tick trong giỏ
export function PlaceOrder({ total, summary, breakdown, addresses, buyNow, vouchers, children }: { total: string; summary: string; breakdown: string; addresses: Address[]; buyNow?: BuyNow; vouchers: { sellerId: string; code: string }[]; children: ReactNode }) {
  const [error, setError] = useState<{ title: string; message: string }>();
  const [selected, setSelected] = useState(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? '');
  const [list, setList] = useState(addresses);
  const [editing, setEditing] = useState<Address | null | 'new'>(null);
  const [formError, setFormError] = useState('');
  const [locating, setLocating] = useState(false);
  const [location, setLocation] = useState<Partial<Address>>({});
  const [method, setMethod] = useState<PaymentMethod>('COD');
  const [pending, startTransition] = useTransition();
  const intent = useRef<{ fingerprint: string; key: string } | null>(null);

  const submit = () => {
    const fingerprint = JSON.stringify({ selected, buyNow, vouchers, method });
    if (intent.current?.fingerprint !== fingerprint) intent.current = { fingerprint, key: crypto.randomUUID() };
    const key = intent.current.key;
    startTransition(async () => {
      const result = await placeOrder(selected, buyNow, vouchers, key, method);
      if (result && !('retrySameKey' in result && result.retrySameKey)) intent.current = null;
      setError(result);
    });
  };

  const note = (
    <p className="text-caption text-fg-muted">
      {breakdown}
      <br />
      {method === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : `Thanh toán qua ${PAYMENT_METHOD[method]} (môi trường thử)`} · Mỗi người bán 1 đơn.
    </p>
  );
  const buttons = (className: string) => (
    <>
      <Link href={buyNow ? `/products/${buyNow.productId}` : '/cart'} className={buttonClass('ghost', cx('h-12 border border-border', className))}>
        {buyNow ? 'Huỷ' : 'Quay lại giỏ hàng'}
      </Link>
      <Button className={cx('h-12', className)} disabled={pending || !selected} onClick={submit}>
        {pending ? 'Đang đặt hàng...' : method === 'COD' ? 'Xác nhận đặt hàng' : 'Đặt hàng & thanh toán'}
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
      <section className="rounded-md bg-surface px-4 py-5 md:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 text-brand">Địa chỉ nhận hàng</h2>
          <Button variant="secondary" onClick={() => { setLocation({}); setEditing('new'); }}>+ Thêm địa chỉ mới</Button>
        </div>
        {list.length ? <div className="mt-4 space-y-3">{list.map((address) => (
          <div key={address.id} className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
            <label className="flex flex-1 cursor-pointer gap-3">
              <input type="radio" name="delivery-address" checked={selected === address.id} onChange={() => setSelected(address.id)} />
              <span><strong>{address.recipient} · {address.phone}</strong><br />{[address.street, address.ward, address.district, address.province].join(', ')} {address.isDefault && <span className="text-brand">· Mặc định</span>}</span>
            </label>
            <button className="text-brand" onClick={() => { setLocation({}); setEditing(address); }}>Sửa</button>
            <button className="text-fg-secondary" onClick={() => startTransition(async () => { const result = await deleteAddress(address.id); if (result.error) setFormError(result.error); else { const next = list.filter((a) => a.id !== address.id); setList(next); if (selected === address.id) setSelected(next[0]?.id ?? ''); } })}>Xoá</button>
          </div>
        ))}</div> : <p className="mt-4 text-fg-secondary">Bạn chưa có địa chỉ nhận hàng. Thêm địa chỉ để tiếp tục đặt hàng.</p>}
        {!selected && <p className="mt-2 text-caption text-fg-muted">Vui lòng thêm địa chỉ nhận hàng trước khi đặt hàng.</p>}
        {formError && <p role="alert" className="mt-2 text-error">{formError}</p>}
      </section>
      {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
        <form key={editing === 'new' ? 'new' : editing.id} className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-md bg-surface p-6" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const value = Object.fromEntries(['recipient', 'phone', 'province', 'district', 'ward', 'street'].map((key) => [key, String(data.get(key) ?? '').trim()])); startTransition(async () => { const result = await saveAddress({ ...value, isDefault: data.get('isDefault') === 'on' } as Omit<Address, 'id'>, editing === 'new' ? undefined : editing.id); if (result.error) setFormError(result.error); else if (result.address) { setList((current) => { const updated = current.filter((a) => a.id !== result.address.id).map((a) => ({ ...a, isDefault: result.address.isDefault ? false : a.isDefault })); return [result.address, ...updated]; }); setSelected(result.address.id); setFormError(''); setEditing(null); } }); }}>
          <h2 className="text-h3">{editing === 'new' ? 'Thêm địa chỉ' : 'Sửa địa chỉ'}</h2>
          <button type="button" className="mt-4 text-brand" disabled={locating} onClick={async () => { setLocating(true); try { const result = await getCurrentAddress(); setLocation(result.address); setFormError(result.approximate ? 'Đã điền vị trí gần đúng. Hãy bổ sung các ô còn trống và kiểm tra địa chỉ trước khi lưu.' : 'Kiểm tra lại địa chỉ tự điền trước khi lưu.'); } catch (cause) { setFormError(cause instanceof Error ? cause.message : 'Không lấy được địa chỉ. Hãy nhập địa chỉ thủ công.'); } finally { setLocating(false); } }}>📍 {locating ? 'Đang lấy vị trí...' : 'Dùng vị trí của tôi'}</button>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{([['recipient', 'Họ và tên'], ['phone', 'Số điện thoại'], ['province', 'Tỉnh/Thành phố'], ['district', 'Quận/Huyện'], ['ward', 'Phường/Xã'], ['street', 'Địa chỉ cụ thể']] as const).map(([name, label]) => <Field key={`${name}-${location[name] ?? ''}`} name={name} label={label} required defaultValue={location[name] ?? (editing === 'new' ? '' : editing[name])} />)}</div>
          <label className="mt-4 flex gap-2"><input type="checkbox" name="isDefault" defaultChecked={editing !== 'new' && editing.isDefault} /> Đặt làm địa chỉ mặc định</label>
          {formError && <p role="alert" className="mt-3 text-error">{formError}</p>}
          <div className="mt-6 flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => { setEditing(null); setFormError(''); }}>Trở lại</Button><Button type="submit" disabled={pending}>Lưu địa chỉ</Button></div>
        </form>
      </div>}
      {children}
      <section className="flex flex-col gap-2 rounded-md bg-surface px-4 py-4 md:px-6">
        <p className="font-medium">Phương thức thanh toán</p>
        <div className="flex flex-wrap gap-2">
          {(['COD', 'VNPAY', 'MOMO'] as const).map((value) => (
            <label key={value} className={cx('flex cursor-pointer items-center gap-2 rounded-sm border px-4 py-2 has-focus-visible:ring-2 has-focus-visible:ring-brand', method === value ? 'border-brand bg-brand-subtle text-brand' : 'border-border')}>
              <input type="radio" name="payment-method" className="sr-only" checked={method === value} onChange={() => setMethod(value)} />
              <span>{PAYMENT_METHOD[value]}</span>
            </label>
          ))}
        </div>
        {method !== 'COD' && <p className="text-caption text-fg-muted">Bạn sẽ được chuyển sang cổng {PAYMENT_METHOD[method]} (sandbox, không trừ tiền thật). Tất cả đơn trong lần đặt này thanh toán một lần; chưa thanh toán sau {PAYMENT_TIMEOUT_MINUTES} phút đơn sẽ tự huỷ.</p>}
        {method === 'MOMO' && (
          <p role="status" className="text-caption text-fg-secondary">
            Mã QR Sandbox có thể không mở được trong app MoMo thường. Chỉ tiếp tục với ví hoặc thẻ test được MoMo hỗ trợ. Nếu chưa có thông tin test, chọn VNPay Sandbox hoặc COD ngay tại đây.
          </p>
        )}
      </section>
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
