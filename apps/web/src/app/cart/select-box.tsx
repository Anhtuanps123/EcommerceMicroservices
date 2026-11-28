'use client';

import { useOptimistic, useTransition } from 'react';
import { selectCartItems } from '@/lib/cart-actions';
import { cx } from '@/components/ui';

// Ô tick: 1 item / cả shop / cả giỏ (items không truyền)
export function SelectBox({
  checked,
  items,
  label,
  className,
}: {
  checked: boolean;
  items?: { productId: string; variantId: string | null }[];
  label?: string;
  className?: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();
  const toggle = () =>
    startTransition(async () => {
      setOptimistic(!optimistic);
      await selectCartItems(!optimistic, items?.map(({ productId, variantId }) => ({ productId, variantId: variantId ?? undefined })));
    });

  return (
    <label className={cx('flex shrink-0 cursor-pointer items-center gap-2', pending && 'opacity-60', className)}>
      <input type="checkbox" checked={optimistic} onChange={toggle} disabled={pending} className="size-4.5 accent-brand" aria-label={label ?? 'Chọn'} />
      {label && <span>{label}</span>}
    </label>
  );
}
