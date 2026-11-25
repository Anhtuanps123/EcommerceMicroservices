'use client';

import { useState, useTransition } from 'react';
import { deleteAddress, saveAddress } from '@/lib/order-actions';
import type { Address } from '@/lib/types';
import { Button, Field } from '@/components/ui';

const fields = [['recipient', 'Họ và tên'], ['phone', 'Số điện thoại'], ['province', 'Tỉnh/Thành phố'], ['district', 'Quận/Huyện'], ['ward', 'Phường/Xã'], ['street', 'Địa chỉ cụ thể']] as const;

export function AddressBook({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [error, setError] = useState('');
  const [location, setLocation] = useState<Partial<Address>>({});
  const [locating, setLocating] = useState(false);
  const [pending, transition] = useTransition();
  return <>
    <div className="flex items-center justify-between gap-4"><h1 className="text-h1">Sổ địa chỉ</h1><Button onClick={() => { setLocation({}); setEditing('new'); }}>+ Thêm địa chỉ mới</Button></div>
    {error && <p role="alert" className="text-error">{error}</p>}
    <div className="space-y-3">{addresses.length ? addresses.map((address) => <section key={address.id} className="rounded-md bg-surface p-5">
      <p className="font-semibold">{address.recipient} · {address.phone} {address.isDefault && <span className="text-brand">· Mặc định</span>}</p>
      <p className="mt-1 text-fg-secondary">{[address.street, address.ward, address.district, address.province].join(', ')}</p>
      <div className="mt-3 flex gap-4"><button className="text-brand" onClick={() => { setLocation({}); setEditing(address); }}>Sửa</button>
        {!address.isDefault && <button className="text-brand" onClick={() => transition(async () => { const { id: _, ...value } = address; const result = await saveAddress({ ...value, isDefault: true }, address.id); if (result.error) setError(result.error); else if (result.address) setAddresses((items) => items.map((a) => ({ ...a, isDefault: a.id === address.id }))); })}>Đặt mặc định</button>}
        <button className="text-fg-secondary" onClick={() => transition(async () => { const result = await deleteAddress(address.id); if (result.error) setError(result.error); else setAddresses((items) => items.filter((a) => a.id !== address.id)); })}>Xoá</button>
      </div>
    </section>) : <p className="rounded-md bg-surface p-8 text-fg-secondary">Bạn chưa có địa chỉ nhận hàng.</p>}</div>
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
      <form key={editing === 'new' ? 'new' : editing.id} className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-md bg-surface p-6" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const value = Object.fromEntries(fields.map(([key]) => [key, String(data.get(key) ?? '').trim()])); transition(async () => { const result = await saveAddress({ ...value, isDefault: data.get('isDefault') === 'on' } as Omit<Address, 'id'>, editing === 'new' ? undefined : editing.id); if (result.error) setError(result.error); else if (result.address) { setAddresses((items) => [result.address, ...items.filter((a) => a.id !== result.address.id).map((a) => ({ ...a, isDefault: result.address.isDefault ? false : a.isDefault }))]); setError(''); setEditing(null); } }); }}>
        <h2 className="text-h3">{editing === 'new' ? 'Thêm địa chỉ' : 'Sửa địa chỉ'}</h2>
        <button type="button" className="mt-4 text-brand" disabled={locating} onClick={() => { setLocating(true); navigator.geolocation.getCurrentPosition(async ({ coords }) => { try { const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`); const place = (await res.json()).address; setLocation({ province: place.state ?? place.city ?? '', district: place.city_district ?? place.county ?? '', ward: place.suburb ?? place.village ?? '', street: [place.house_number, place.road].filter(Boolean).join(' ') }); setError('Kiểm tra lại địa chỉ tự điền trước khi lưu.'); } catch { setError('Không thể lấy địa chỉ từ vị trí hiện tại.'); } finally { setLocating(false); } }, () => { setError('Không lấy được vị trí. Hãy cấp quyền GPS hoặc nhập địa chỉ.'); setLocating(false); }); }}>📍 {locating ? 'Đang lấy vị trí...' : 'Dùng vị trí của tôi'}</button>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields.map(([name, label]) => <Field key={`${name}-${location[name] ?? ''}`} name={name} label={label} required defaultValue={location[name] ?? (editing === 'new' ? '' : editing[name])} />)}</div>
        <label className="mt-4 flex gap-2"><input type="checkbox" name="isDefault" defaultChecked={editing !== 'new' && editing.isDefault} /> Đặt làm địa chỉ mặc định</label>
        {error && <p role="alert" className="mt-3 text-error">{error}</p>}
        <div className="mt-6 flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Trở lại</Button><Button type="submit" disabled={pending}>Lưu địa chỉ</Button></div>
      </form>
    </div>}
  </>;
}
