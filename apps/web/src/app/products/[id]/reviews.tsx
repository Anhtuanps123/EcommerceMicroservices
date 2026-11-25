'use client';

import { useEffect, useState } from 'react';
import { api, query } from '@/lib/api';
import { buyerName, formatDateTime } from '@/lib/format';
import type { PublicUser, ReviewList } from '@/lib/types';
import { Stars } from '@/components/stars';
import { chipClass, cx } from '@/components/ui';

const LIMIT = 5;

// Figma 71:7254 / 75:17333: điểm TB + phân bố sao, lọc theo sao, phân trang (client, không đổi URL trang sản phẩm)
export function ProductReviews({ productId }: { productId: string }) {
  const [rating, setRating] = useState<number>();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReviewList>();
  const [users, setUsers] = useState(new Map<string, PublicUser>());
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    api<ReviewList>(`/reviews${query({ productId, rating, page, limit: LIMIT })}`)
      .then(async (list) => {
        const ids = [...new Set(list.items.flatMap((review) => (review.buyerId ? [review.buyerId] : [])))];
        const found = ids.length ? await api<PublicUser[]>(`/auth/users${query({ ids: ids.join(',') })}`).catch(() => []) : [];
        if (!active) return;
        setUsers(new Map(found.map((user) => [user.id, user])));
        setData(list);
        setError(false);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, [productId, rating, page]);

  const summary = data?.summary;
  const pages = data ? Math.ceil(data.total / LIMIT) : 0;
  const filter = (value?: number) => (setRating(value), setPage(1));

  return (
    <section className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
      <h2 className="text-h3 text-fg-secondary">ĐÁNH GIÁ SẢN PHẨM</h2>
      {error && <p className="text-error">Không tải được đánh giá.</p>}
      {summary && (
        <div className="flex flex-col gap-4 rounded-sm border border-brand-subtle bg-brand-subtle/40 p-4 md:flex-row md:items-center md:gap-8">
          <div className="flex flex-col items-center gap-1">
            <p className="text-brand">
              <span className="text-display">{summary.average.toFixed(1)}</span> trên 5
            </p>
            <Stars rating={summary.average} size="size-5" />
            <p className="text-caption text-fg-muted">{summary.count} đánh giá</p>
          </div>
          <div className="flex flex-1 flex-col gap-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center gap-2 text-caption">
                <span className="w-10">{star} sao</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                  <span className="block h-full bg-warning" style={{ width: `${summary.count ? (summary.distribution[star - 1] / summary.count) * 100 : 0}%` }} />
                </span>
                <span className="w-8 text-right text-fg-muted">{summary.distribution[star - 1]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={chipClass(!rating)} onClick={() => filter()}>
          Tất cả
        </button>
        {[5, 4, 3, 2, 1].map((star) => (
          <button key={star} type="button" className={chipClass(rating === star)} onClick={() => filter(star)}>
            {star} sao ({summary?.distribution[star - 1] ?? 0})
          </button>
        ))}
      </div>

      {data && !data.items.length && <p className="py-6 text-center text-fg-muted">{rating ? 'Không có đánh giá phù hợp.' : 'Chưa có đánh giá nào.'}</p>}
      <ul className="flex flex-col">
        {data?.items.map((review) => (
          <li key={review.id} className="flex flex-col gap-2 border-t border-border py-4 first:border-t-0">
            <p className="font-medium">{review.buyerId ? buyerName(users.get(review.buyerId), review.buyerId) : 'Người mua ẩn danh'}</p>
            <Stars rating={review.rating} />
            <p className="text-caption text-fg-muted">
              {formatDateTime(review.createdAt)}
              {review.variantLabel && ` | Phân loại: ${review.variantLabel}`}
            </p>
            {review.content && <p className="whitespace-pre-line">{review.content}</p>}
            {review.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {review.images.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="size-18 rounded-sm object-cover" />
                  </a>
                ))}
              </div>
            )}
            {review.reply && (
              <div className="rounded-sm bg-muted p-3">
                <p className="text-caption font-medium">Phản hồi của người bán</p>
                <p className="whitespace-pre-line text-fg-secondary">{review.reply}</p>
              </div>
            )}
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className={cx('size-9 rounded-sm', n === page ? 'bg-brand text-on-brand' : 'hover:bg-muted')} onClick={() => setPage(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
