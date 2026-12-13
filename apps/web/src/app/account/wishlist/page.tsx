import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Heart } from 'lucide-react';
import { api, query } from '@/lib/api';
import { pageParam } from '@/lib/catalog';
import { authed } from '@/lib/session';
import type { Paged, Product } from '@/lib/types';
import { Breadcrumb, EmptyState, buttonClass } from '@/components/ui';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';

export const metadata: Metadata = { title: 'Sản phẩm yêu thích — MarketHub' };

const LIMIT = 18;

export default function WishlistPage(props: PageProps<'/account/wishlist'>) {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Tài khoản', href: '/account' }, { label: 'Sản phẩm yêu thích' }]} />
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
        <Wishlist {...props} />
      </Suspense>
    </div>
  );
}

async function Wishlist({ searchParams }: PageProps<'/account/wishlist'>) {
  const page = pageParam((await searchParams).page);
  const { items, total } = await authed('/account/wishlist', (token) =>
    api<Paged<Product>>(`/wishlist${query({ page, limit: LIMIT })}`, { token, cache: 'no-store' }),
  );

  return (
    <>
      <h1 className="text-h2">Sản phẩm yêu thích ({total})</h1>
      {items.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => `/account/wishlist${query({ page: target })}`} />
        </>
      ) : (
        <div className="rounded-md bg-surface">
          <EmptyState icon={Heart} title="Chưa có sản phẩm yêu thích" description="Bấm ♥ trên sản phẩm để lưu lại và xem sau.">
            <Link href="/" className={buttonClass('primary')}>
              Khám phá sản phẩm
            </Link>
          </EmptyState>
        </div>
      )}
    </>
  );
}
