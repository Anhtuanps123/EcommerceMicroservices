'use client';

import { type ReactNode, useState, useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { addToCart } from '@/lib/cart-actions';
import { Banner, Button, QuantityStepper } from '@/components/ui';

// children: dòng người bán (Figma: giữa số lượng và nút)
export function AddToCart({ productId, stock, children }: { productId: string; stock: number; children: ReactNode }) {
  const [quantity, setQuantity] = useState(1);
  const [result, setResult] = useState<{ error?: string; added?: boolean }>({});
  const [pending, startTransition] = useTransition();

  const submit = (buyNow: boolean) =>
    startTransition(async () => {
      const { error } = await addToCart(productId, quantity, buyNow);
      setResult({ error, added: !error });
    });

  if (stock < 1)
    return (
      <>
        <Banner tone="error">Sản phẩm đã hết hàng.</Banner>
        {children}
      </>
    );

  return (
    <>
      <div className="flex items-center gap-6">
        <QuantityStepper value={quantity} max={stock} onChange={setQuantity} />
        <span className="text-fg-secondary">{stock} sản phẩm có sẵn</span>
      </div>
      {children}
      {result.error && <Banner tone="error">{result.error}</Banner>}
      {result.added && (
        <p className="flex items-center gap-2 text-success">
          <CheckCircle2 className="size-5" /> Đã thêm vào giỏ hàng.
        </p>
      )}
      <div className="flex gap-4 pt-2">
        <Button variant="secondary" className="h-12 w-55 bg-brand-subtle" disabled={pending} onClick={() => submit(false)}>
          Thêm vào giỏ hàng
        </Button>
        <Button className="h-12 w-45" disabled={pending} onClick={() => submit(true)}>
          Mua ngay
        </Button>
      </div>
    </>
  );
}
