'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { removeCartItem, updateCartItem } from '@/lib/cart-actions';
import { formatPrice } from '@/lib/format';
import type { CartItem } from '@/lib/types';
import { ProductImage } from '@/components/product-card';
import { QuantityStepper, cx } from '@/components/ui';

// grid = CART_GRID (truyền từ server, client không import được hằng số từ module server)
export function CartRow({ item, grid }: { item: CartItem; grid: string }) {
  const { product } = item;
  const [quantity, setQuantity] = useState(item.quantity);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const change = (value: number) => {
    setQuantity(value);
    startTransition(async () => {
      const result = await updateCartItem(item.productId, value);
      setError(result.error);
      if (result.error) setQuantity(item.quantity);
    });
  };
  const remove = () => startTransition(async () => setError((await removeCartItem(item.productId)).error));

  const removeButton = (
    <button onClick={remove} disabled={pending} className={cx('justify-self-center hover:text-brand', !product && 'text-brand')}>
      Xoá
    </button>
  );

  // Sp đã bị seller xoá (product = null)
  if (!product)
    return (
      <div className={cx(grid, 'border-t border-border py-4 text-fg-muted')}>
        <div className="flex items-center gap-4">
          <div className="flex size-20 items-center justify-center bg-page">
            <ImageIcon className="size-8" />
          </div>
          <div>
            <p>Sản phẩm không còn bán</p>
            <p className="text-caption">Người bán đã xoá sản phẩm này</p>
          </div>
        </div>
        <span />
        <span />
        <span />
        {removeButton}
      </div>
    );

  // Tồn kho giảm sau khi thêm vào giỏ → báo trước khi đặt (backend trả 409 khi reserve)
  const stockError = product.stock < 1 ? 'Sản phẩm đã hết hàng' : quantity > product.stock ? `Chỉ còn ${product.stock} sản phẩm` : undefined;

  return (
    <div className={cx(grid, 'border-t border-border py-4', pending && 'opacity-60')}>
      <Link href={`/products/${product.id}`} className="flex items-center gap-4 hover:text-brand">
        <ProductImage product={product} className="size-20 shrink-0" iconClassName="size-8" />
        <div className="min-w-0">
          <p className="line-clamp-2">{product.name}</p>
          <p className="text-caption text-fg-muted">{product.category?.name ?? 'Chưa phân loại'}</p>
        </div>
      </Link>
      <span className="text-center">{formatPrice(product.price)}</span>
      <div className="flex flex-col items-center gap-1">
        <QuantityStepper value={quantity} max={Math.max(product.stock, 1)} onChange={change} />
        {(error ?? stockError) && <span className="text-caption text-error">{error ?? stockError}</span>}
      </div>
      <span className="text-center text-price text-brand">{formatPrice(Number(product.price) * quantity)}</span>
      {removeButton}
    </div>
  );
}
