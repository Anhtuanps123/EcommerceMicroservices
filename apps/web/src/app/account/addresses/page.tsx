import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MapPin } from 'lucide-react';
import { getAddresses } from '@/lib/addresses';
import { AddressText } from '@/components/address-form';
import { Breadcrumb, EmptyState } from '@/components/ui';
import { AddressFormButton, DeleteAddressButton, SetDefaultButton } from './address-buttons';

export const metadata: Metadata = { title: 'Sổ địa chỉ — MarketHub' };

export default function AddressesPage() {
  return (
    <div className="flex flex-col gap-4 pt-2 pb-4">
      <Breadcrumb items={[{ label: 'Tài khoản', href: '/account' }, { label: 'Sổ địa chỉ' }]} />
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-h1">Sổ địa chỉ</h1>
        <AddressFormButton className="h-10 md:h-11 md:w-50">+ Thêm địa chỉ mới</AddressFormButton>
      </div>
      <Suspense fallback={<div className="h-60 rounded-md bg-surface" />}>
        <AddressList />
      </Suspense>
    </div>
  );
}

// Figma: Address Book — mặc định đầu tiên, không xoá được địa chỉ mặc định
async function AddressList() {
  const addresses = await getAddresses('/account/addresses');
  if (!addresses.length) {
    return (
      <section className="rounded-md bg-surface">
        <EmptyState icon={MapPin} title="Chưa có địa chỉ nào" description="Thêm địa chỉ nhận hàng để đặt hàng nhanh hơn." />
      </section>
    );
  }
  return (
    <section className="rounded-md bg-surface">
      {addresses.map((address) => (
        <div key={address.id} className="flex flex-col gap-3 border-t border-border px-4 py-4 first:border-t-0 md:flex-row md:items-center md:gap-6 md:px-6 md:py-5">
          <AddressText address={address} />
          <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
            <div className="flex gap-4 font-medium text-brand">
              <AddressFormButton address={address} className="hover:underline">
                Sửa
              </AddressFormButton>
              {!address.isDefault && <DeleteAddressButton id={address.id} />}
            </div>
            <SetDefaultButton id={address.id} disabled={address.isDefault} />
          </div>
        </div>
      ))}
    </section>
  );
}
