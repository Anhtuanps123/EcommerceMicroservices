import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Store } from 'lucide-react';
import { getProduct, getRecommendations, getSeller } from '@/lib/catalog';
import { shopName } from '@/lib/format';
import { ChatButton } from '@/components/chat-button';
import { ChatWidget } from '@/components/chat-widget';
import type { ChatProduct } from '@/components/chat-app';
import { getCurrentUser, getToken } from '@/lib/session';
import { Breadcrumb } from '@/components/ui';
import { LikeButton } from '@/components/like-button';
import { ProductGrid } from '@/components/product-card';
import { TrackView } from '@/components/track-view';
import { AddToCart } from './add-to-cart';
import { Gallery } from './gallery';
import { ProductReviews } from './reviews';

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
      <TrackView productId={product.id} />
      <Breadcrumb
        hideLastOnMobile
        items={[
          { label: 'Trang chủ', href: '/' },
          ...(product.category ? [{ label: product.category.name, href: `/search?categoryId=${product.category.id}` }] : []),
          { label: product.name },
        ]}
      />

      <section className="flex flex-col gap-5 rounded-md bg-surface p-4 md:flex-row md:gap-6 md:p-6 lg:gap-8">
        <Gallery product={product} />
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-h1">{product.name}</h1>
            <LikeButton productId={product.id} label className="relative shrink-0 pt-1" />
          </div>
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
          <AddToCart product={product}>
            <Suspense fallback={<div className="h-5" />}>
              <Seller sellerId={product.sellerId} product={{ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl }} />
            </Suspense>
          </AddToCart>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
        <h2 className="text-h3 text-fg-secondary">MÔ TẢ SẢN PHẨM</h2>
        <p className="whitespace-pre-line">{product.description || 'Người bán chưa thêm mô tả.'}</p>
      </section>

      <ProductReviews productId={product.id} />

      <Suspense>
        <Related productId={product.id} />
      </Suspense>
    </div>
  );
}

// Đã đăng nhập (không phải shop của mình) → chat nổi ngay trên trang; còn lại nút mở /chat (khách → login)
async function Seller({ sellerId, product }: { sellerId: string; product: ChatProduct }) {
  const [seller, user, token] = await Promise.all([getSeller(sellerId), getCurrentUser(), getToken()]);
  const name = shopName(seller, sellerId);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3 font-medium">
      <Store className="size-5" />
      {name}
      <Link href={`/shop/${sellerId}`} className="ml-4 text-brand hover:underline">
        Xem shop ›
      </Link>
      {user && token && user.id !== sellerId ? (
        <ChatWidget token={token} userId={user.id} sellerId={sellerId} shopName={name} product={product} className="ml-auto h-9" />
      ) : (
        <ChatButton sellerId={sellerId} productId={product.id} next={`/products/${product.id}`} className="ml-auto h-9" />
      )}
    </div>
  );
}

// 10.10: cùng danh mục, bán chạy → đánh giá cao; thiếu bù bán chạy toàn sàn
async function Related({ productId }: { productId: string }) {
  const related = await getRecommendations([productId], 6).catch(() => []);
  if (!related.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h3 text-fg-secondary">CÓ THỂ BẠN CŨNG THÍCH</h2>
      <ProductGrid products={related} row />
    </section>
  );
}
