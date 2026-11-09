import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Store } from 'lucide-react';
import { getProduct, getProducts, getSeller } from '@/lib/catalog';
import { formatPrice, shopName } from '@/lib/format';
import type { Product } from '@/lib/types';
import { Breadcrumb } from '@/components/ui';
import { ProductCard, ProductImage } from '@/components/product-card';
import { AddToCart } from './add-to-cart';

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: `${product?.name ?? 'Không tìm thấy sản phẩm'} — MarketHub` };
}

export default function ProductPage({ params }: PageProps<'/products/[id]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải sản phẩm...</p>}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({ params }: Pick<PageProps<'/products/[id]'>, 'params'>) {
  const product = await getProduct((await params).id);
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb
        hideLastOnMobile
        items={[
          { label: 'Trang chủ', href: '/' },
          ...(product.category ? [{ label: product.category.name, href: `/search?categoryId=${product.category.id}` }] : []),
          { label: product.name },
        ]}
      />

      <section className="flex flex-col gap-5 rounded-md bg-surface p-4 md:flex-row md:gap-6 md:p-6 lg:gap-8">
        <ProductImage product={product} className="w-full shrink-0 rounded-sm md:w-75 lg:w-112.5" iconClassName="size-18" />
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <h1 className="text-h1">{product.name}</h1>
          <p className="flex gap-4 text-fg-secondary">
            Danh mục:
            {product.category ? (
              <Link href={`/search?categoryId=${product.category.id}`} className="font-medium text-brand hover:underline">
                {product.category.name}
              </Link>
            ) : (
              <span className="font-medium text-fg">Chưa phân loại</span>
            )}
          </p>
          <p className="rounded-sm bg-page px-5 py-4 text-price-lg text-brand">{formatPrice(product.price)}</p>
          <AddToCart productId={product.id} stock={product.stock}>
            <Suspense fallback={<div className="h-5" />}>
              <Seller sellerId={product.sellerId} />
            </Suspense>
          </AddToCart>
          <p className="text-caption text-fg-muted">
            Mua ngay: thêm sản phẩm vào giỏ và mở Giỏ hàng. Đơn sẽ gồm mọi sản phẩm đang có trong giỏ.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
        <h2 className="text-h3 text-fg-secondary">MÔ TẢ SẢN PHẨM</h2>
        <p className="whitespace-pre-line">{product.description || 'Người bán chưa thêm mô tả.'}</p>
      </section>

      {product.category && (
        <Suspense>
          <Related product={product} />
        </Suspense>
      )}
    </div>
  );
}

async function Seller({ sellerId }: { sellerId: string }) {
  const seller = await getSeller(sellerId);
  return (
    <div className="flex items-center gap-2 font-medium">
      <Store className="size-5" />
      {shopName(seller, sellerId)}
      <Link href={`/shop/${sellerId}`} className="ml-4 text-brand hover:underline">
        Xem shop ›
      </Link>
    </div>
  );
}

async function Related({ product }: { product: Product }) {
  const { items } = await getProducts({ categoryId: product.categoryId ?? undefined, limit: 7 });
  const related = items.filter((item) => item.id !== product.id).slice(0, 6);
  if (!related.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h3 text-fg-secondary">SẢN PHẨM CÙNG DANH MỤC</h2>
      {/* < lg: 4 sp (2 / 4 cột) */}
      <div className="grid grid-cols-2 gap-3 max-lg:[&>:nth-child(n+5)]:hidden md:grid-cols-4 lg:grid-cols-6">
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
