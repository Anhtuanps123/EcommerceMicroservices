import type { Metadata } from 'next';
import { Suspense } from 'react';
import { api } from '@/lib/api';
import { authed, requireSeller } from '@/lib/session';
import type { Voucher } from '@/lib/types';
import { VoucherManager } from './voucher-manager';

export const metadata: Metadata = { title: 'Voucher — MarketHub' };

export default function SellerVouchersPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải voucher...</p>}>
      <Vouchers />
    </Suspense>
  );
}

// SELLER: voucher shop; ADMIN: voucher MarketHub (dùng cho mọi shop)
async function Vouchers() {
  const user = await requireSeller('/seller/vouchers');
  const vouchers = await authed('/seller/vouchers', (token) => api<Voucher[]>('/vouchers/mine', { token, cache: 'no-store' }));
  return <VoucherManager vouchers={vouchers} platform={user.role === 'ADMIN'} />;
}
