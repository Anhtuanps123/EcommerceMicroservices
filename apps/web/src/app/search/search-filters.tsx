import Link from 'next/link';
import { Star } from 'lucide-react';
import { Button, Input, cx } from '@/components/ui';

type Filters = { minPrice?: number; maxPrice?: number; minRating?: number };

// Lọc khoảng giá (form GET, giữ từ khoá / danh mục / sort qua input ẩn) + số sao (link)
export function SearchFilters({ filters, keep, href }: { filters: Filters; keep: Record<string, string | undefined>; href: (next: Filters) => string }) {
  const active = filters.minPrice !== undefined || filters.maxPrice !== undefined || !!filters.minRating;
  return (
    <div className="flex flex-col gap-4">
      <form action="/search" className="flex flex-col gap-2">
        <h3 className="text-body font-medium">Khoảng giá (₫)</h3>
        {Object.entries(keep).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
        {filters.minRating && <input type="hidden" name="minRating" value={filters.minRating} />}
        <div className="flex items-center gap-2">
          <Input name="minPrice" type="number" min={0} step={1000} defaultValue={filters.minPrice} placeholder="Từ" aria-label="Giá từ" />
          <span className="text-fg-muted">–</span>
          <Input name="maxPrice" type="number" min={0} step={1000} defaultValue={filters.maxPrice} placeholder="Đến" aria-label="Giá đến" />
        </div>
        <Button variant="secondary" className="h-9">Áp dụng</Button>
      </form>
      <div className="flex flex-col gap-1">
        <h3 className="text-body font-medium">Đánh giá</h3>
        {[5, 4, 3].map((rating) => (
          <Link
            key={rating}
            href={href({ ...filters, minRating: filters.minRating === rating ? undefined : rating })}
            className={cx('flex items-center gap-1 rounded-sm px-2 py-1', filters.minRating === rating ? 'bg-brand-subtle text-brand' : 'hover:text-brand')}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={cx('size-4', i < rating ? 'fill-warning text-warning' : 'text-border')} />
            ))}
            {rating < 5 && <span className="text-caption">trở lên</span>}
          </Link>
        ))}
      </div>
      {active && (
        <Link href={href({})} className="text-brand hover:underline">
          Xoá bộ lọc
        </Link>
      )}
    </div>
  );
}
