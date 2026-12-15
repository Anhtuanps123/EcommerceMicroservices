import Link from 'next/link';
import { Image as ImageIcon, Star } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';
import { LikeButton } from './like-button';
import { cx } from './ui';

// Ảnh 1:1, chưa có imageUrl → icon placeholder
export function ProductImage({ product, className, iconClassName }: { product: Product; className?: string; iconClassName?: string }) {
  return (
    <div className={cx('flex aspect-square items-center justify-center overflow-hidden bg-page text-fg-muted', className)}>
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh do seller nhập URL bất kỳ, không cấu hình được remotePatterns
        <img src={product.imageUrl} alt={product.name} className="size-full object-cover" />
      ) : (
        <ImageIcon className={iconClassName ?? 'size-10'} />
      )}
    </div>
  );
}

// Figma: Product Card 190×274; < lg = variant Compact: "Kho" xuống dòng dưới giá
export function ProductCard({ product }: { product: Product }) {
  // ♥ nằm ngoài <Link> (không lồng button trong a)
  return (
    <div className="relative flex flex-col overflow-hidden rounded-md bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-popover">
      <Link href={`/products/${product.id}`} className="flex flex-col">
        <div className="relative">
          <ProductImage product={product} />
          {!!product.discountPercent && <span className="absolute top-0 left-0 rounded-br-sm bg-brand px-1.5 py-0.5 text-caption font-medium text-on-brand">-{product.discountPercent}%</span>}
          {product.stock <= 0 && <span className="absolute right-2 bottom-2 rounded-sm bg-fg px-2 py-1 text-caption font-medium text-surface">Hết hàng</span>}
        </div>
        <div className="flex flex-col gap-1 p-2">
          <p className="line-clamp-2 min-h-10" title={product.name}>
            {product.name}
          </p>
          <p className="text-caption text-fg-muted">{product.category?.name ?? 'Chưa phân loại'}</p>
          {/* 10.11: điểm đánh giá + đã bán (chỉ hiện khi có) */}
          {(!!product.ratingCount || !!product.soldCount) && (
            <p className="flex items-center gap-1 text-caption text-fg-secondary">
              {!!product.ratingCount && (
                <>
                  <Star className="size-3.5 fill-warning text-warning" />
                  {product.ratingAvg?.toFixed(1)}
                </>
              )}
              {!!product.ratingCount && !!product.soldCount && <span className="text-fg-muted">·</span>}
              {!!product.soldCount && <span>Đã bán {product.soldCount}</span>}
            </p>
          )}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-2">
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-price text-brand">{formatPrice(product.price)}</span>
              {product.originalPrice && <s className="text-caption text-fg-muted">{formatPrice(product.originalPrice)}</s>}
            </span>
            {product.stock > 0 && <span className="text-caption text-fg-secondary">Kho: {product.stock}</span>}
          </div>
        </div>
      </Link>
      <LikeButton productId={product.id} className="absolute top-2 right-2 rounded-full bg-surface/90 p-1.5 shadow-card" />
    </div>
  );
}

// Lưới sp 2 / 4 / 6 cột; row → 1 hàng (< lg chỉ 4 sp)
export function ProductGrid({ products, row, className }: { products: Product[]; row?: boolean; className?: string }) {
  return (
    <div className={cx('grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6', row && 'max-lg:[&>:nth-child(n+5)]:hidden', className)}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
