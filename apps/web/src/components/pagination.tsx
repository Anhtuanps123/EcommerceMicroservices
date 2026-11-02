import Link from 'next/link';
import { cx } from './ui';

const item = 'flex size-9 items-center justify-center rounded-sm border text-body font-medium';

// Figma: Pagination Item — ‹ tối đa 5 số quanh trang hiện tại ›
export function Pagination({ page, total, limit, href }: { page: number; total: number; limit: number; href: (page: number) => string }) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, index) => start + index);

  const arrow = (target: number, label: string) =>
    target < 1 || target > pages ? (
      <span className={cx(item, 'border-border text-fg-muted')}>{label}</span>
    ) : (
      <Link href={href(target)} className={cx(item, 'border-border bg-surface hover:border-brand hover:text-brand')}>
        {label}
      </Link>
    );

  return (
    <nav className="flex justify-center gap-2">
      {arrow(page - 1, '‹')}
      {numbers.map((number) => (
        <Link
          key={number}
          href={href(number)}
          className={cx(item, number === page ? 'border-brand bg-brand text-on-brand' : 'border-border bg-surface hover:border-brand hover:text-brand')}
        >
          {number}
        </Link>
      ))}
      {arrow(page + 1, '›')}
    </nav>
  );
}
