import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PackageOpen, Store } from 'lucide-react';
import { api, query } from '@/lib/api';
import { getCategories, getProducts, getSeller, idParam, pageParam, sortParam, textParam } from '@/lib/catalog';
import { shopName } from '@/lib/format';
import { getCurrentUser, getToken } from '@/lib/session';
import type { FollowStatus } from '@/lib/types';
import { FollowButton } from '@/components/follow-button';
import { ChatButton } from '@/components/chat-button';
import { Breadcrumb, EmptyState, Input, chipClass } from '@/components/ui';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';
import { SortSelect } from '@/components/sort-select';

export const metadata: Metadata = { title: 'Gian hàng — MarketHub' };

const LIMIT = 12;

export default function ShopPage(props: PageProps<'/shop/[sellerId]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải gian hàng...</p>}>
      <Shop {...props} />
    </Suspense>
  );
}

async function Shop({ params, searchParams }: PageProps<'/shop/[sellerId]'>) {
  const [{ sellerId }, filters] = await Promise.all([params, searchParams]);
  const search = textParam(filters.search);
  const categoryId = idParam(filters.categoryId);
  const page = pageParam(filters.page);
  const sort = sortParam(filters.sort, 'newest');
  const seller = await getSeller(sellerId);
  if (!seller) notFound();

  const [categories, { items, total }, user, token] = await Promise.all([
    getCategories(),
    getProducts({ sellerId, search, categoryId, page, limit: LIMIT, sort }),
    getCurrentUser(),
    getToken(),
  ]);
  // Đã đăng nhập → trạng thái theo dõi; khách / lỗi → chỉ số người theo dõi
  const guest: FollowStatus = { following: false, followers: seller.followers ?? 0 };
  const follow = user && token ? await api<FollowStatus>(`/auth/follows/${sellerId}`, { token, cache: 'no-store' }).catch(() => guest) : guest;
  const name = shopName(seller, sellerId);
  const href = (next: { categoryId?: string; page?: number }) => `/shop/${sellerId}${query({ search, categoryId, sort: sort === 'newest' ? undefined : sort, ...next })}`;

  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Trang chủ', href: '/' }, { label: name }]} />

      <section className="flex flex-wrap items-center gap-4 rounded-md bg-surface p-4 md:gap-6 md:p-6">
        <div className="flex size-14 shrink-0 items-center md:size-18 justify-center rounded-full bg-brand-subtle text-brand">
          <Store className="size-7 md:size-9" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-h2">{name}</h1>
          <p className="text-fg-secondary">{total} sản phẩm</p>
        </div>
        {seller.role === 'SELLER' && user?.id !== sellerId && (
          <div className="flex items-start gap-3">
            <FollowButton key={String(follow.following)} sellerId={sellerId} initial={follow} />
            <ChatButton sellerId={sellerId} next={`/shop/${sellerId}`} />
          </div>
        )}
        {/* GET form: tìm trong shop, giữ danh mục đang chọn */}
        <form className="w-full md:w-90">
          {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
          {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
          <Input name="search" defaultValue={search} placeholder="Tìm trong shop..." />
        </form>
      </section>

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex gap-2 overflow-x-auto md:flex-wrap">
          {[{ id: '', name: 'Tất cả' }, ...categories].map((item) => (
            <Link key={item.id} href={href({ categoryId: item.id, page: undefined })} className={chipClass(item.id === categoryId)}>
              {item.name}
            </Link>
          ))}
        </div>
        <div className="shrink-0">
          <SortSelect value={sort} fallback="newest" options={['newest', 'best_selling', 'rating', 'price_asc', 'price_desc', 'discount']} />
        </div>
      </div>

      {items.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </>
      ) : (
        <div className="rounded-md bg-surface">
          <EmptyState icon={PackageOpen} title="Không có sản phẩm" description="Thử từ khoá hoặc danh mục khác." />
        </div>
      )}
    </div>
  );
}
