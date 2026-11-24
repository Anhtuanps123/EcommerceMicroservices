'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { LocateFixed } from 'lucide-react';
import { saveAddress } from '@/lib/address-actions';
import { formatAddress } from '@/lib/format';
import type { Address, AddressInput } from '@/lib/types';
import { Badge, Banner, Button, Field, cx } from './ui';

const EMPTY: AddressInput = { fullName: '', phone: '', province: '', district: '', ward: '', street: '' };

// Tên · SĐT, địa chỉ, Badge mặc định (Figma: Address Card / Address Option)
export function AddressText({ address, inline }: { address: Address; inline?: boolean }) {
  return (
    <div className={cx('flex min-w-0 flex-1 flex-col gap-1', inline && 'lg:flex-row lg:items-center lg:gap-4')}>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{address.fullName}</span>
        <span className="text-fg-muted">|</span>
        <span className="text-fg-secondary">{address.phone}</span>
      </p>
      <p className={cx('text-fg-secondary', inline && 'lg:text-fg')}>{formatAddress(address)}</p>
      {address.isDefault && (
        <span>
          <Badge tone="brand">Mặc định</Badge>
        </span>
      )}
    </div>
  );
}

// GPS trình duyệt → Nominatim (OpenStreetMap) đổi toạ độ ra địa chỉ; trường nào không có thì giữ nguyên
async function locate(): Promise<Partial<AddressInput>> {
  const { coords } = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10_000 }),
  );
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=vi&lat=${coords.latitude}&lon=${coords.longitude}`,
  );
  if (!res.ok) throw new Error('reverse geocode failed');
  const { address: a = {} } = await res.json();
  return {
    province: a.state ?? a.city,
    district: a.city_district ?? a.county ?? (a.state ? a.city ?? a.town : undefined),
    ward: a.quarter ?? a.suburb ?? a.village ?? a.neighbourhood,
    street: [a.house_number, a.road].filter(Boolean).join(' ') || undefined,
  };
}

// Figma: Address Form (modal) — thêm (address rỗng) / sửa; lưu xong trả địa chỉ đã lưu
export function AddressForm({ address, onSaved, onCancel }: { address?: Address; onSaved: (address: Address) => void; onCancel: () => void }) {
  const [values, setValues] = useState<AddressInput>(address ?? EMPTY);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [locating, setLocating] = useState(false);
  const [pending, startTransition] = useTransition();

  const field = (key: keyof Omit<AddressInput, 'isDefault'>) => ({
    name: key,
    value: values[key],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [key]: event.target.value }),
  });

  const useLocation = async () => {
    setLocating(true);
    setError(undefined);
    try {
      const found = Object.fromEntries(Object.entries(await locate()).filter(([, value]) => value));
      setValues((current) => ({ ...current, ...found }));
      setNotice('Đã điền theo vị trí hiện tại, vui lòng kiểm tra lại.');
    } catch {
      setNotice(undefined);
      setError('Không lấy được vị trí hiện tại, vui lòng nhập tay.');
    }
    setLocating(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveAddress(address?.id, values);
      setError(result.error);
      if (result.data) onSaved(result.data);
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-h2">{address ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}</h2>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
        <Button type="button" variant="secondary" className="h-10 shrink-0" disabled={locating || pending} onClick={useLocation}>
          <LocateFixed className="size-4.5" />
          {locating ? 'Đang lấy vị trí...' : 'Dùng vị trí hiện tại'}
        </Button>
        <p className="text-caption text-fg-muted">Tự điền tỉnh/thành, quận/huyện, phường/xã và đường theo GPS — kiểm tra lại trước khi lưu.</p>
      </div>
      {notice && !error && <Banner tone="success">{notice}</Banner>}
      {error && <Banner tone="error">{error}</Banner>}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Họ tên người nhận" placeholder="Nguyễn Văn An" required maxLength={100} autoFocus {...field('fullName')} />
        <Field label="Số điện thoại" placeholder="0901 234 567" required type="tel" maxLength={15} {...field('phone')} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Tỉnh / Thành phố" placeholder="VD: TP. Hồ Chí Minh" required maxLength={100} {...field('province')} />
        <Field label="Quận / Huyện" placeholder="VD: Quận 1" required maxLength={100} {...field('district')} />
        <Field label="Phường / Xã" placeholder="VD: Phường Bến Nghé" required maxLength={100} {...field('ward')} />
      </div>
      <Field label="Địa chỉ cụ thể" placeholder="Số nhà, tên đường, toà nhà..." required maxLength={200} {...field('street')} />
      {!address?.isDefault && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4.5 accent-brand"
            checked={!!values.isDefault}
            onChange={(event) => setValues({ ...values, isDefault: event.target.checked })}
          />
          Đặt làm địa chỉ mặc định
        </label>
      )}
      <div className="flex justify-end gap-3 *:h-11 *:flex-1 md:*:flex-none">
        <Button type="button" variant="ghost" className="border border-border md:w-30" disabled={pending} onClick={onCancel}>
          Trở lại
        </Button>
        <Button className="md:w-40" disabled={pending || locating}>
          {pending ? 'Đang lưu...' : 'Lưu địa chỉ'}
        </Button>
      </div>
    </form>
  );
}
