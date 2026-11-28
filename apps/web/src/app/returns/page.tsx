import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReturnListView } from '@/components/return-list';

export const metadata: Metadata = { title: 'Trả hàng / Hoàn tiền — MarketHub' };

export default function ReturnsPage({ searchParams }: PageProps<'/returns'>) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-h1">Trả hàng / Hoàn tiền</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải yêu cầu...</p>}>
        <ReturnListView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
