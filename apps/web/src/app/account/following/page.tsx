import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Store } from 'lucide-react';
import { api, query } from '@/lib/api';
import { pageParam } from '@/lib/catalog';
import { shopName } from '@/lib/format';
import { authed } from '@/lib/session';
import type { FollowedShop, Paged } from '@/lib/types';
import { Breadcrumb, EmptyState, buttonClass } from '@/components/ui';
import { FollowButton } from '@/components/follow-button';
import { Pagination } from '@/components/pagination';

export const metadata: Metadata = { title: 'Shop đang theo dõi — MarketHub' };

const LIMIT = 20;

export default function FollowingPage(props: PageProps<'/account/following'>) {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Tài khoản', href: '/account' }, { label: 'Shop đang theo dõi' }]} />
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải...</p>}>
        <Following {...props} />
      </Suspense>
    </div>
  );
}

async function Following({ searchParams }: PageProps<'/account/following'>) {
  const page = pageParam((await searchParams).page);
  const { items, total } = await authed('/account/following', (token) =>
    api<Paged<FollowedShop>>(`/auth/follows${query({ page, limit: LIMIT })}`, { token, cache: 'no-store' }),
  );

  return (
    <>
      <h1 className="text-h2">Shop đang theo dõi ({total})</h1>
      {items.length ? (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((shop) => (
              <div key={shop.id} className="flex items-center gap-4 rounded-md bg-surface p-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand">
                  <Store className="size-6" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/shop/${shop.id}`} className="truncate font-medium hover:text-brand">
                    {shopName(shop, shop.id)}
                  </Link>
                  <span className="text-caption text-fg-secondary">{shop.followers} người theo dõi</span>
                </div>
                <FollowButton sellerId={shop.id} initial={{ following: true, followers: shop.followers }} compact />
              </div>
            ))}
          </div>
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => `/account/following${query({ page: target })}`} />
        </>
      ) : (
        <div className="rounded-md bg-surface">
          <EmptyState icon={Store} title="Chưa theo dõi shop nào" description="Theo dõi shop để xem nhanh sản phẩm của shop bạn thích.">
            <Link href="/" className={buttonClass('primary')}>
              Khám phá sản phẩm
            </Link>
          </EmptyState>
        </div>
      )}
    </>
  );
}
