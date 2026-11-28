'use client';

import { useRouter, useSearchParams } from 'next/navigation';

type Sort = 'newest' | 'price_asc' | 'price_desc';

export function SearchSort({ value }: { value: Sort }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <label className="flex items-center gap-2 text-fg-secondary">
      <span>Sắp xếp:</span>
      <select
        aria-label="Sắp xếp sản phẩm"
        className="max-w-35 rounded-sm border border-border bg-surface px-2 py-1 text-fg focus-visible:outline-2 focus-visible:outline-brand"
        value={value}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          if (event.target.value === 'newest') params.delete('sort');
          else params.set('sort', event.target.value);
          params.delete('page');
          router.push(`/search${params.size ? `?${params.toString()}` : ''}`);
        }}
      >
        <option value="newest">Mới nhất</option>
        <option value="price_asc">Giá tăng dần</option>
        <option value="price_desc">Giá giảm dần</option>
      </select>
    </label>
  );
}
