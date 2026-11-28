import type { Metadata } from 'next';
import { Suspense } from 'react';
import { api } from '@/lib/api';
import { authed } from '@/lib/session';
import type { Address } from '@/lib/types';
import { Breadcrumb } from '@/components/ui';
import { AddressBook } from './address-book';

export const metadata: Metadata = { title: 'Sổ địa chỉ — MarketHub' };

export default function AddressesPage() {
  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: 'Tài khoản', href: '/account' }, { label: 'Sổ địa chỉ' }]} />
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải địa chỉ...</p>}>
        <Addresses />
      </Suspense>
    </div>
  );
}

// Đọc cookie → phải nằm trong Suspense (cacheComponents)
async function Addresses() {
  const addresses = await authed('/account/addresses', (token) => api<Address[]>('/auth/addresses', { token, cache: 'no-store' }));
  return <AddressBook initial={addresses} />;
}
