'use client';

import { useState } from 'react';
import type { Product } from '@/lib/types';
import { ProductImage } from '@/components/product-card';

// Ảnh lớn + hàng thumbnail (Figma 71:7254); không có images → ảnh đơn imageUrl
export function Gallery({ product }: { product: Product }) {
  const urls = product.images?.map((i) => i.url) ?? [];
  const [active, setActive] = useState(0);
  const main = { ...product, imageUrl: urls[active] ?? product.imageUrl };

  return (
    <div className="flex w-full shrink-0 flex-col gap-3 md:w-75 lg:w-112.5">
      <ProductImage product={main} className="w-full rounded-sm" iconClassName="size-18" />
      {urls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {urls.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Xem ảnh ${i + 1} trên ${urls.length} của ${product.name}`}
              aria-pressed={i === active}
              className={`size-16 shrink-0 overflow-hidden rounded-sm border-2 ${i === active ? 'border-brand' : 'border-transparent'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh URL bất kỳ */}
              <img src={url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
