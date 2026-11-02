import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PackageOpen, Store } from 'lucide-react';
import { query } from '@/lib/api';
import { getCategories, getProducts, getSeller, idParam, pageParam, textParam } from '@/lib/catalog';
import { shopName } from '@/lib/format';
import { Breadcrumb, EmptyState, Input, chipClass } from '@/components/ui';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';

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
  const seller = await getSeller(sellerId);
  if (!seller) notFound();

  const [categories, { items, total }] = await Promise.all([
    getCategories(),
    getProducts({ sellerId, search, categoryId, page, limit: LIMIT }),
  ]);
  const name = shopName(seller, sellerId);
  const href = (next: { categoryId?: string; page?: number }) => `/shop/${sellerId}${query({ search, categoryId, ...next })}`;

  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={[{ label: 'Trang chủ', href: '/' }, { label: name }]} />

      <section className="flex items-center gap-6 rounded-md bg-surface p-6">
        <div className="flex size-18 items-center justify-center rounded-full bg-brand-subtle text-brand">
          <Store className="size-9" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-h2">{name}</h1>
          <p className="text-fg-secondary">{total} sản phẩm</p>
        </div>
        {/* GET form: tìm trong shop, giữ danh mục đang chọn */}
        <form className="w-90">
          {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
          <Input name="search" defaultValue={search} placeholder="Tìm trong shop..." />
        </form>
      </section>

      <div className="flex flex-wrap gap-2">
        {[{ id: '', name: 'Tất cả' }, ...categories].map((item) => (
          <Link key={item.id} href={href({ categoryId: item.id, page: undefined })} className={chipClass(item.id === categoryId)}>
            {item.name}
          </Link>
        ))}
      </div>

      {items.length ? (
        <>
          <div className="grid grid-cols-6 gap-3">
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
