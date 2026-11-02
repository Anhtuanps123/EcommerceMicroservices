import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Search } from 'lucide-react';
import { query } from '@/lib/api';
import { getCategories, getProducts, idParam, pageParam, textParam } from '@/lib/catalog';
import { Breadcrumb, EmptyState, chipClass, cx } from '@/components/ui';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';

export const metadata: Metadata = { title: 'Tìm kiếm — MarketHub' };

const LIMIT = 20;

export default function SearchPage({ searchParams }: PageProps<'/search'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tìm...</p>}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<'/search'>, 'searchParams'>) {
  const params = await searchParams;
  const search = textParam(params.search);
  const categoryId = idParam(params.categoryId);
  const page = pageParam(params.page);
  const [categories, { items, total }] = await Promise.all([getCategories(), getProducts({ search, categoryId, page, limit: LIMIT })]);
  const category = categories.find((item) => item.id === categoryId);
  // Giữ từ khoá khi đổi danh mục / trang
  const href = (next: { categoryId?: string; page?: number }) => `/search${query({ search, categoryId, ...next })}`;

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: 'Trang chủ', href: '/' },
        ...(category ? [{ label: category.name, href: href({ categoryId: category.id, page: undefined }) }] : []),
        { label: 'Kết quả tìm kiếm' },
      ]}
    />
  );

  if (!items.length)
    return (
      <div className="flex flex-col gap-4">
        {breadcrumb}
        <div className="flex flex-col items-center gap-6 rounded-md bg-surface pb-12">
          <EmptyState icon={Search} title="Không tìm thấy sản phẩm" description="Thử từ khoá khác hoặc chọn danh mục khác." />
          <div className="-mt-6 flex flex-wrap justify-center gap-3">
            {categories.slice(0, 4).map((item) => (
              <Link key={item.id} href={`/search?categoryId=${item.id}`} className={chipClass()}>
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {breadcrumb}
      <div className="flex items-start gap-5">
        <aside className="flex w-45 shrink-0 flex-col gap-1 rounded-md bg-surface py-4">
          <h2 className="px-4 pb-2 text-h3">Danh mục</h2>
          {[{ id: '', name: 'Tất cả' }, ...categories].map((item) => (
            <Link
              key={item.id}
              href={href({ categoryId: item.id, page: undefined })}
              className={cx(
                'border-l-2 px-4 py-2',
                item.id === categoryId ? 'border-brand bg-brand-subtle font-medium text-brand' : 'border-transparent hover:text-brand',
              )}
            >
              {item.name}
            </Link>
          ))}
        </aside>

        <div className="flex flex-1 flex-col gap-4">
          <div className="flex items-center justify-between rounded-md bg-surface px-4 py-3">
            <p className="text-fg-secondary">
              {search ? (
                <>
                  Kết quả cho <span className="font-medium text-brand">“{search}”</span>
                </>
              ) : (
                'Tất cả sản phẩm'
              )}
              {category && ` · ${category.name}`} · {total} sản phẩm
            </p>
            <p className="text-fg-secondary">
              Sắp xếp: <span className="font-medium text-fg">Mới nhất</span>
            </p>
          </div>
          <div className="grid grid-cols-5 gap-3">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </div>
      </div>
    </div>
  );
}
