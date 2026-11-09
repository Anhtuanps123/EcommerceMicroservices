'use client';

import { type ReactNode, useState, useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { addToCart } from '@/lib/cart-actions';
import { Banner, Button, QuantityStepper } from '@/components/ui';
import { StickyBar } from '@/components/sticky-bar';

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
      {/* Mobile: nút nằm ở Sticky Bar; tablet dọc full width; desktop ngang */}
      <div className="hidden flex-col gap-3 pt-2 md:flex lg:flex-row lg:gap-4">
        <Button variant="secondary" className="h-12 bg-brand-subtle lg:w-55" disabled={pending} onClick={() => submit(false)}>
          Thêm vào giỏ hàng
        </Button>
        <Button className="h-12 lg:w-45" disabled={pending} onClick={() => submit(true)}>
          Mua ngay
        </Button>
      </div>
      <StickyBar spacer="h-18">
        <div className="flex gap-3">
          <Button variant="secondary" className="h-12 flex-1 bg-brand-subtle" disabled={pending} onClick={() => submit(false)}>
            Thêm vào giỏ hàng
          </Button>
          <Button className="h-12 flex-1" disabled={pending} onClick={() => submit(true)}>
            Mua ngay
          </Button>
        </div>
      </StickyBar>
    </>
  );
}
