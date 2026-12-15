import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SearchX, Search } from 'lucide-react';
import { query } from '@/lib/api';
import { filterParams, getCategories, getProducts, idParam, pageParam, sortParam, textParam } from '@/lib/catalog';
import { Breadcrumb, EmptyState, chipClass, cx } from '@/components/ui';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';
import { SortSelect } from '@/components/sort-select';
import { SearchFilters } from './search-filters';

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
  const defaultSort = search ? 'relevance' : 'newest';
  const sort = sortParam(params.sort, defaultSort);
  const filters = filterParams(params);
  const filtered = filters.minPrice !== undefined || filters.maxPrice !== undefined || !!filters.minRating;
  const [categories, { items, total }] = await Promise.all([getCategories(), getProducts({ search, categoryId, page, limit: LIMIT, sort, ...filters })]);
  const category = categories.find((item) => item.id === categoryId);
  const categoryItems = [{ id: '', name: 'Tất cả' }, ...categories];
  // Giữ từ khoá / sort / bộ lọc khi đổi danh mục, trang, lọc
  const urlSort = sort === defaultSort ? undefined : sort;
  const href = (next: { categoryId?: string; page?: number; minPrice?: number; maxPrice?: number; minRating?: number }) =>
    `/search${query({ search, categoryId, sort: urlSort, ...filters, ...next })}`;
  const filterPanel = (
    <SearchFilters filters={filters} keep={{ search, categoryId, sort: urlSort }} href={(next) => href({ minPrice: undefined, maxPrice: undefined, minRating: undefined, ...next, page: undefined })} />
  );

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: 'Trang chủ', href: '/' },
        ...(category ? [{ label: category.name, href: href({ categoryId: category.id, page: undefined }) }] : []),
        { label: 'Kết quả tìm kiếm' },
      ]}
    />
  );

  if (!items.length && !filtered)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="sr-only">Kết quả tìm kiếm</h1>
        {breadcrumb}
        <div className="flex flex-col items-center gap-6 rounded-md bg-surface pb-12">
          <EmptyState icon={Search} title="Không tìm thấy sản phẩm" description="Thử từ khoá khác hoặc chọn danh mục khác." />
          <div className="-mt-6 flex flex-wrap justify-center gap-3 px-4">
            {categories.slice(0, 4).map((item, index) => (
              <Link key={item.id} href={`/search?categoryId=${item.id}`} className={cx(chipClass(), index === 3 && 'hidden md:block')}>
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Kết quả tìm kiếm</h1>
      {breadcrumb}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-5">
        {/* < lg: sidebar → card chip (mobile cuộn ngang, tablet wrap) */}
        <div className="flex gap-3 overflow-x-auto rounded-md bg-surface p-4 md:flex-wrap lg:hidden">
          {categoryItems.map((item) => (
            <Link key={item.id} href={href({ categoryId: item.id, page: undefined })} className={chipClass(item.id === categoryId)}>
              {item.name}
            </Link>
          ))}
        </div>
        <aside className="hidden w-45 shrink-0 flex-col gap-1 rounded-md bg-surface py-4 lg:flex">
          <h2 className="px-4 pb-2 text-h3">Danh mục</h2>
          {categoryItems.map((item) => (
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
          <div className="mt-3 border-t border-border px-4 pt-4">{filterPanel}</div>
        </aside>

        {/* < lg: bộ lọc thu gọn */}
        <details className="rounded-md bg-surface p-4 lg:hidden" open={filtered}>
          <summary className="cursor-pointer font-medium">Bộ lọc{filtered && ' (đang áp dụng)'}</summary>
          <div className="pt-4">{filterPanel}</div>
        </details>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {/* Mobile 2 dòng: kết quả / "N sản phẩm … Sắp xếp" */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-surface px-4 py-3">
            <p className="w-full text-fg-secondary md:w-auto">
              {search ? (
                <>
                  Kết quả cho <span className="font-medium text-brand">“{search}”</span>
                </>
              ) : (
                'Tất cả sản phẩm'
              )}
              {category && ` · ${category.name}`}
              <span className="hidden md:inline"> · {total} sản phẩm</span>
            </p>
            <p className="text-fg-secondary md:hidden">{total} sản phẩm</p>
            <SortSelect value={sort} fallback={defaultSort} options={search ? undefined : ['newest', 'best_selling', 'rating', 'price_asc', 'price_desc', 'discount']} />
          </div>
          {items.length ? (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
            </>
          ) : (
            <div className="flex flex-col items-center rounded-md bg-surface pb-8">
              <EmptyState icon={SearchX} title="Không có sản phẩm phù hợp bộ lọc" description="Nới khoảng giá hoặc giảm số sao để xem thêm sản phẩm." />
              <Link href={href({ minPrice: undefined, maxPrice: undefined, minRating: undefined, page: undefined })} className="-mt-4 text-brand hover:underline">
                Xoá bộ lọc
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
