import { Star } from 'lucide-react';
import { cx } from './ui';

// Hiển thị sao (rating làm tròn); onSelect → chọn được (form đánh giá)
export function Stars({ rating, size = 'size-4', onSelect }: { rating: number; size?: string; onSelect?: (rating: number) => void }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Star className={cx(size, n <= Math.round(rating) ? 'fill-warning text-warning' : 'text-border')} />;
        return onSelect ? (
          <button key={n} type="button" aria-label={`${n} sao`} onClick={() => onSelect(n)}>
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        );
      })}
    </span>
  );
}
