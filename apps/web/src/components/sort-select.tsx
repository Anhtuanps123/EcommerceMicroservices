'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SORT_OPTIONS, type ProductSort } from '@/lib/catalog';

// Đổi sort → giữ filter khác trên URL, về trang 1; giá trị mặc định không ghi lên URL
export function SortSelect({ value, fallback, options = SORT_OPTIONS.map((option) => option.value) }: { value: ProductSort; fallback: ProductSort; options?: ProductSort[] }) {
  const router = useRouter();
  const pathname = usePathname();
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
          if (event.target.value === fallback) params.delete('sort');
          else params.set('sort', event.target.value);
          params.delete('page');
          router.push(`${pathname}${params.size ? `?${params.toString()}` : ''}`);
        }}
      >
        {SORT_OPTIONS.filter((option) => options.includes(option.value)).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
