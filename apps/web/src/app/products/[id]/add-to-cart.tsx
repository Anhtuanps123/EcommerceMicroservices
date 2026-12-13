'use client';

import { type ReactNode, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { addToCart } from '@/lib/cart-actions';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';
import { Banner, Button, chipClass, QuantityStepper } from '@/components/ui';
import { StickyBar } from '@/components/sticky-bar';

// children: dòng người bán (Figma: giữa số lượng và nút)
export function AddToCart({ product, children }: { product: Product; children: ReactNode }) {
  const groups = product.variantGroups ?? [];
  const variants = product.variants ?? [];
  const [picked, setPicked] = useState<(string | undefined)[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [result, setResult] = useState<{ error?: string; added?: boolean }>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // Biến thể khớp lựa chọn hiện tại (chỉ khi đã chọn đủ nhóm)
  const variant = variants.find((v) => v.option1 === picked[0] && (v.option2 ?? undefined) === (groups[1] ? picked[1] : undefined));
  const stock = variants.length ? (variant?.stock ?? variants.reduce((n, v) => n + v.stock, 0)) : product.stock;
  const prices = variants.map((v) => Number(v.price));
  const price = variant
    ? formatPrice(variant.price)
    : prices.length && Math.min(...prices) !== Math.max(...prices)
      ? `${formatPrice(Math.min(...prices))} – ${formatPrice(Math.max(...prices))}`
      : formatPrice(product.price);

  // Lựa chọn hết hàng: không có biến thể nào còn stock khớp với lựa chọn nhóm kia
  const soldOut = (group: number, option: string) =>
    !variants.some((v) => (group ? v.option2 : v.option1) === option && v.stock > 0 && (!picked[1 - group] || (group ? v.option1 : v.option2) === picked[1 - group]));

  const submit = (buyNow: boolean) => {
    if (variants.length && !variant) return setResult({ error: 'Vui lòng chọn phân loại hàng.' });
    // Mua ngay: sang checkout với đúng sp/phân loại/số lượng, giỏ giữ nguyên
    if (buyNow)
      return router.push(`/checkout?${new URLSearchParams({ buy: product.id, qty: String(quantity), ...(variant && { variant: variant.id }) })}`);
    startTransition(async () => {
      const { error } = await addToCart(product.id, quantity, false, variant?.id);
      setResult({ error, added: !error });
    });
  };

  // 10.20: giá gốc theo phân loại đang chọn (chưa chọn → giá gốc của sp = phân loại rẻ nhất)
  const originalPrice = variant ? variant.originalPrice : product.originalPrice;
  const percent = variant
    ? originalPrice && Math.max(1, Math.round((1 - Number(variant.price) / Number(originalPrice)) * 100))
    : product.discountPercent;
  const priceBox = (
    <p className="flex flex-wrap items-baseline gap-x-3 rounded-sm bg-page px-5 py-4">
      {originalPrice && <s className="text-fg-muted">{formatPrice(originalPrice)}</s>}
      <span className="text-price-lg text-brand">{price}</span>
      {!!percent && <span className="rounded-sm bg-brand px-1.5 py-0.5 text-caption font-medium text-on-brand">-{percent}%</span>}
    </p>
  );

  if (product.stock < 1)
    return (
      <>
        {priceBox}
        <Banner tone="error">Sản phẩm đã hết hàng.</Banner>
        {children}
      </>
    );

  return (
    <>
      {priceBox}
      {groups.map((group, g) => (
        <div key={group.name} className="flex flex-col gap-2 md:flex-row md:items-start md:gap-6">
          <span className="w-24 shrink-0 pt-2 text-fg-secondary">{group.name}</span>
          <div className="flex flex-wrap gap-2">
            {group.options.map((option) => (
              <button
                key={option}
                type="button"
                disabled={soldOut(g, option)}
                onClick={() => {
                  setPicked((p) => Object.assign([...p], { [g]: p[g] === option ? undefined : option }));
                  setQuantity(1);
                  setResult({});
                }}
                className={`${chipClass(picked[g] === option)} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-6">
        <QuantityStepper value={quantity} max={Math.max(stock, 1)} onChange={setQuantity} />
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
