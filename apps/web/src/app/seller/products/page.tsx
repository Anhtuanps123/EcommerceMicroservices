import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Package, Plus } from 'lucide-react';
import { query } from '@/lib/api';
import { getCategories, getProducts, idParam, pageParam, textParam } from '@/lib/catalog';
import { formatPrice } from '@/lib/format';
import { requireSeller } from '@/lib/session';
import { Pagination } from '@/components/pagination';
import { ProductImage } from '@/components/product-card';
import { Badge, EmptyState, Input, buttonClass, chipClass, cx } from '@/components/ui';
import { DeleteProductButton } from './delete-product-button';

export const metadata: Metadata = { title: 'Sản phẩm của tôi — MarketHub' };

const LIMIT = 10;
const GRID = 'grid grid-cols-[1fr_130px_80px_110px_110px] items-center gap-4 px-6';
const addButton = (
  <Link href="/seller/products/new" className={buttonClass('primary', 'h-10')}>
    <Plus className="size-5" /> Thêm sản phẩm
  </Link>
);

export default function SellerProductsPage({ searchParams }: PageProps<'/seller/products'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải sản phẩm...</p>}>
      <ProductList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductList({ searchParams }: Pick<PageProps<'/seller/products'>, 'searchParams'>) {
  const params = await searchParams;
  const search = textParam(params.search);
  const categoryId = idParam(params.categoryId);
  const page = pageParam(params.page);
  const href = (next: { categoryId?: string; page?: number }) => `/seller/products${query({ search, categoryId, page, ...next })}`;
  const user = await requireSeller(href({}));
  const [{ items: products, total }, categories] = await Promise.all([
    getProducts({ sellerId: user.id, search, categoryId, page, limit: LIMIT }),
    getCategories(),
  ]);
  const filtered = search || categoryId;

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1">Sản phẩm của tôi</h1>
          <p className="text-fg-secondary">{total} sản phẩm</p>
        </div>
        {addButton}
      </div>

      {!total && !filtered ? (
        <div className="rounded-md bg-surface">
          <EmptyState icon={Package} title="Chưa có sản phẩm" description="Thêm sản phẩm đầu tiên để bắt đầu bán hàng.">
            <div className="mt-4">{addButton}</div>
          </EmptyState>
        </div>
      ) : (
        <>
          {/* GET form: tìm theo tên, giữ danh mục đang chọn */}
          <div className="flex flex-col gap-3 rounded-md bg-surface p-4">
            <form className="w-90">
              {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
              <Input name="search" defaultValue={search} placeholder="Tìm theo tên sản phẩm..." />
            </form>
            <div className="flex flex-wrap gap-2">
              <Link href={href({ categoryId: '', page: undefined })} className={chipClass(!categoryId)}>
                Tất cả
              </Link>
              {categories.map((category) => (
                <Link key={category.id} href={href({ categoryId: category.id, page: undefined })} className={chipClass(category.id === categoryId)}>
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <section className="rounded-md bg-surface">
            <div className={cx(GRID, 'py-4 text-fg-secondary')}>
              <span>Sản phẩm</span>
              <span className="text-right">Giá</span>
              <span className="text-center">Kho</span>
              <span>Trạng thái</span>
              <span className="text-right">Thao tác</span>
            </div>
            {!products.length && <p className="border-t border-border py-12 text-center text-fg-muted">Không tìm thấy sản phẩm phù hợp.</p>}
            {products.map((product) => (
              <div key={product.id} className={cx(GRID, 'border-t border-border py-3')}>
                <Link href={`/products/${product.id}`} className="flex items-center gap-4 hover:text-brand">
                  <ProductImage product={product} className="size-14 shrink-0" iconClassName="size-6" />
                  <div className="min-w-0">
                    <p className="line-clamp-2">{product.name}</p>
                    <p className="text-caption text-fg-muted">{product.category?.name ?? 'Chưa phân loại'}</p>
                  </div>
                </Link>
                <span className="text-right">{formatPrice(product.price)}</span>
                <span className="text-center">{product.stock}</span>
                <span>{product.stock > 0 ? <Badge tone="success">Đang bán</Badge> : <Badge tone="error">Hết hàng</Badge>}</span>
                <span className="flex justify-end gap-3">
                  <Link href={`/seller/products/${product.id}/edit`} className="text-brand hover:underline">
                    Sửa
                  </Link>
                  <DeleteProductButton id={product.id} name={product.name} />
                </span>
              </div>
            ))}
          </section>
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </>
      )}
    </>
  );
}
