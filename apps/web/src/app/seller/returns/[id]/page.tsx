import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReturnDetailView } from '@/components/return-list';

export const metadata: Metadata = { title: 'Chi tiết trả hàng — Kênh người bán' };

export default function SellerReturnPage({ params }: PageProps<'/seller/returns/[id]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải yêu cầu...</p>}>
      <ReturnDetailView params={params} seller />
    </Suspense>
  );
}
