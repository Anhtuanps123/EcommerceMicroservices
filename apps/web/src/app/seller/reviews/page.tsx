import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MessageSquare } from 'lucide-react';
import { api, query } from '@/lib/api';
import { getUsers, pageParam, textParam } from '@/lib/catalog';
import { buyerName, formatDateTime } from '@/lib/format';
import { authed, requireSeller } from '@/lib/session';
import type { ReviewList } from '@/lib/types';
import { Pagination } from '@/components/pagination';
import { ScrollTabs } from '@/components/scroll-tabs';
import { Stars } from '@/components/stars';
import { EmptyState, cx } from '@/components/ui';
import { ReplyForm } from './reply-form';

export const metadata: Metadata = { title: 'Đánh giá — Kênh người bán' };

const LIMIT = 10;
const TABS = [
  ['', 'Tất cả'],
  ['false', 'Chưa phản hồi'],
  ['true', 'Đã phản hồi'],
] as const;

export default function SellerReviewsPage({ searchParams }: PageProps<'/seller/reviews'>) {
  return (
    <>
      <h1 className="text-h1">Đánh giá</h1>
      <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải đánh giá...</p>}>
        <Reviews searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reviews({ searchParams }: Pick<PageProps<'/seller/reviews'>, 'searchParams'>) {
  const params = await searchParams;
  const replied = ['true', 'false'].includes(textParam(params.replied)) ? textParam(params.replied) : '';
  const page = pageParam(params.page);
  const href = (next: { replied?: string; page?: number }) => `/seller/reviews${query({ replied, page, ...next })}`;
  await requireSeller(href({}));
  const { items: reviews, total } = await authed(href({}), (token) =>
    api<ReviewList>(`/reviews/seller${query({ replied, page, limit: LIMIT })}`, { token, cache: 'no-store' }),
  );
  const buyers = await getUsers(reviews.map((review) => review.buyerId ?? ''));

  return (
    <>
      <ScrollTabs className="rounded-md bg-surface">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={href({ replied: key, page: undefined })}
            aria-current={key === replied ? 'page' : undefined}
            className={cx('shrink-0 border-b-2 px-4 py-3 text-center whitespace-nowrap md:flex-1 md:px-0', key === replied ? 'border-brand font-medium text-brand' : 'border-transparent hover:text-brand')}
          >
            {label}
          </Link>
        ))}
      </ScrollTabs>

      {!reviews.length ? (
        <div className="rounded-md bg-surface">
          <EmptyState icon={MessageSquare} title="Chưa có đánh giá" description="Đánh giá người mua gửi cho sản phẩm của bạn sẽ hiển thị ở đây." />
        </div>
      ) : (
        <>
          {reviews.map((review) => (
            <article key={review.id} className="flex flex-col gap-2 rounded-md bg-surface p-4 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/products/${review.productId}`} className="font-medium hover:text-brand">
                  {review.orderItem?.name}
                  {review.variantLabel && <span className="text-caption font-normal text-fg-muted"> · {review.variantLabel}</span>}
                </Link>
                <span className="text-caption text-fg-muted">{formatDateTime(review.createdAt)}</span>
              </div>
              <p className="flex items-center gap-2 text-fg-secondary">
                <Stars rating={review.rating} />
                {review.anonymous ? 'Người mua ẩn danh' : buyerName(buyers.get(review.buyerId ?? ''), review.buyerId ?? '')}
              </p>
              {review.content && <p className="whitespace-pre-line">{review.content}</p>}
              {review.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {review.images.map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" className="size-18 rounded-sm object-cover" />
                  ))}
                </div>
              )}
              {review.reply ? (
                <div className="rounded-sm bg-muted p-3">
                  <p className="text-caption font-medium">Phản hồi của bạn · {formatDateTime(review.repliedAt!)}</p>
                  <p className="whitespace-pre-line text-fg-secondary">{review.reply}</p>
                </div>
              ) : (
                <ReplyForm reviewId={review.id} />
              )}
            </article>
          ))}
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </>
      )}
    </>
  );
}
