'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { removeCartItem, updateCartItem } from '@/lib/cart-actions';
import { formatPrice, variantLabel } from '@/lib/format';
import type { CartItem } from '@/lib/types';
import { ProductImage } from '@/components/product-card';
import { SelectBox } from './select-box';
import { QuantityStepper, cx } from '@/components/ui';

const thumb = 'size-18 shrink-0 md:size-20';

// grid = CART_GRID (truyền từ server, client không import được hằng số từ module server)
// < lg: card (thumb + body); ≥ lg: body/hàng con `lg:contents` → thành ô của bảng, "Xoá" về cột cuối
export function CartRow({ item, grid }: { item: CartItem; grid: string }) {
  const { product, variant } = item;
  const [quantity, setQuantity] = useState(item.quantity);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const change = (value: number) => {
    setQuantity(value);
    startTransition(async () => {
      const result = await updateCartItem(item.productId, value, item.variantId);
      setError(result.error);
      if (result.error) setQuantity(item.quantity);
    });
  };
  const remove = () => startTransition(async () => setError((await removeCartItem(item.productId, item.variantId)).error));

  const row = cx(grid, 'flex gap-3 border-t border-border px-4 py-4 md:gap-4 md:px-6', pending && 'opacity-60');
  const removeButton = (
    <button
      onClick={remove}
      disabled={pending}
      className={cx('shrink-0 hover:text-brand lg:order-last lg:col-start-6 lg:justify-self-center', !product && 'text-brand')}
    >
      Xoá
    </button>
  );

  // Sp đã bị seller xoá (product = null) / phân loại không còn
  if (!product || (item.variantId && !variant))
    return (
      <div className={cx(row, 'text-fg-muted')}>
        <div className={cx(thumb, 'flex items-center justify-center bg-page')}>
          <ImageIcon className="size-8" />
        </div>
        <div className="flex min-w-0 flex-1 items-start justify-between gap-3 lg:contents">
          <div>
            <p>{product ? product.name : 'Sản phẩm không còn bán'}</p>
            <p className="text-caption">{product ? 'Phân loại này không còn bán' : 'Người bán đã xoá sản phẩm này'}</p>
          </div>
          {removeButton}
        </div>
      </div>
    );

  // Tồn kho giảm sau khi thêm vào giỏ → báo trước khi đặt (backend trả 409 khi reserve)
  const stock = variant?.stock ?? product.stock;
  const price = variant?.price ?? product.price;
  const stockError = stock < 1 ? 'Sản phẩm đã hết hàng' : quantity > stock ? `Chỉ còn ${stock} sản phẩm` : undefined;

  return (
    <div className={row}>
      <div className="flex shrink-0 items-center gap-3">
        <SelectBox checked={item.selected} items={[item]} />
        <Link href={`/products/${product.id}`}>
          <ProductImage product={product} className={thumb} iconClassName="size-8" />
        </Link>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:contents">
        <Link href={`/products/${product.id}`} className="min-w-0 hover:text-brand">
          <p className="line-clamp-2">{product.name}</p>
          <p className="text-caption text-fg-muted">
            {variant ? `Phân loại: ${variantLabel(variant)}` : (product.category?.name ?? 'Chưa phân loại')}
          </p>
        </Link>
        <div className="flex items-center justify-between gap-3 lg:contents">
          <span className="text-fg-secondary lg:text-center lg:text-fg">{formatPrice(price)}</span>
          {removeButton}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 lg:contents">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 lg:flex-col lg:gap-1">
            <QuantityStepper value={quantity} max={Math.max(stock, 1)} onChange={change} />
            {(error ?? stockError) && <span className="text-caption text-error">{error ?? stockError}</span>}
          </div>
          <span className="text-price text-brand lg:text-center">{formatPrice(Number(price) * quantity)}</span>
        </div>
      </div>
    </div>
  );
}
