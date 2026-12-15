import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { History } from 'lucide-react';
import { getRecent } from '@/lib/recent';
import { clearRecent } from '@/lib/recent-actions';
import { Breadcrumb, EmptyState, buttonClass } from '@/components/ui';
import { ProductGrid } from '@/components/product-card';

export const metadata: Metadata = { title: 'Đã xem gần đây — MarketHub' };

// Khách + đã đăng nhập đều dùng được (khách đọc cookie)
export default function RecentPage() {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Trang chủ', href: '/' }, { label: 'Đã xem gần đây' }]} />
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
        <Recent />
      </Suspense>
    </div>
  );
}

async function Recent() {
  const products = await getRecent();
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-h2">Đã xem gần đây ({products.length})</h1>
        {products.length > 0 && (
          <form action={clearRecent}>
            <button className="text-fg-secondary hover:text-brand">Xoá lịch sử</button>
          </form>
        )}
      </div>
      {products.length ? (
        <ProductGrid products={products} />
      ) : (
        <div className="rounded-md bg-surface">
          <EmptyState icon={History} title="Chưa có sản phẩm đã xem" description="Sản phẩm bạn xem sẽ được lưu lại tại đây (tối đa 20).">
            <Link href="/" className={buttonClass('primary')}>
              Khám phá sản phẩm
            </Link>
          </EmptyState>
        </div>
      )}
    </>
  );
}
