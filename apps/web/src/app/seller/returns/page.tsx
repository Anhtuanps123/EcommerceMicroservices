import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReturnListView } from '@/components/return-list';

export const metadata: Metadata = { title: 'Trả hàng — Kênh người bán' };

export default function SellerReturnsPage({ searchParams }: PageProps<'/seller/returns'>) {
  return (
    <>
      <h1 className="text-h1">Trả hàng / Hoàn tiền</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải yêu cầu...</p>}>
        <ReturnListView searchParams={searchParams} seller />
      </Suspense>
    </>
  );
}
