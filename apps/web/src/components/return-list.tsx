import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { api, ApiError, query } from '@/lib/api';
import { pageParam, textParam } from '@/lib/catalog';
import { formatDateTime, formatPrice, orderCode, RETURN_STATUS } from '@/lib/format';
import { authed, requireSeller } from '@/lib/session';
import type { ReturnList, ReturnRequest, ReturnStatus } from '@/lib/types';
import { Pagination } from './pagination';
import { ReturnDetail } from './return-detail';
import { ScrollTabs } from './scroll-tabs';
import { Badge, EmptyState, cx } from './ui';

const LIMIT = 10;
const TABS: [ReturnStatus | '', string][] = [['', 'Tất cả'], ...Object.entries(RETURN_STATUS).map(([key, { label }]) => [key as ReturnStatus, label] as [ReturnStatus, string])];

// Danh sách yêu cầu trả hàng: buyer GET /returns, seller GET /returns/seller; tab theo trạng thái
export async function ReturnListView({ searchParams, seller }: { searchParams: Promise<Record<string, string | string[] | undefined>>; seller?: boolean }) {
  const params = await searchParams;
  const status = textParam(params.status) in RETURN_STATUS ? textParam(params.status) : '';
  const page = pageParam(params.page);
  const base = seller ? '/seller/returns' : '/returns';
  const href = (next: { status?: string; page?: number }) => `${base}${query({ status, page, ...next })}`;
  if (seller) await requireSeller(href({}));
  const { items, total } = await authed(href({}), (token) =>
    api<ReturnList>(`/returns${seller ? '/seller' : ''}${query({ status, page, limit: LIMIT })}`, { token, cache: 'no-store' }),
  );

  return (
    <>
      <ScrollTabs className="rounded-md bg-surface">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={href({ status: key, page: undefined })}
            aria-current={key === status ? 'page' : undefined}
            className={cx('shrink-0 border-b-2 px-4 py-3 text-center whitespace-nowrap lg:flex-1', key === status ? 'border-brand font-medium text-brand' : 'border-transparent hover:text-brand')}
          >
            {label}
          </Link>
        ))}
      </ScrollTabs>
      {!items.length ? (
        <div className="rounded-md bg-surface">
          <EmptyState icon={RotateCcw} title="Chưa có yêu cầu trả hàng" description={seller ? 'Yêu cầu trả hàng của người mua sẽ hiển thị ở đây.' : 'Bạn có thể yêu cầu trả hàng trong 7 ngày sau khi nhận hàng.'} />
        </div>
      ) : (
        <>
          {items.map((request) => (
            <Link key={request.id} href={`${base}/${request.id}`} className="flex flex-col gap-2 rounded-md bg-surface p-4 hover:shadow-card md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">Đơn {orderCode(request.orderId)}</span>
                <Badge tone={RETURN_STATUS[request.status].tone}>{RETURN_STATUS[request.status].label}</Badge>
              </div>
              <p className="line-clamp-1 text-fg-secondary">{request.items.map(({ orderItem, quantity }) => `${orderItem.name} ×${quantity}`).join(', ')}</p>
              <div className="flex flex-wrap justify-between gap-2 text-caption text-fg-muted">
                <span>
                  {request.reason} · {formatDateTime(request.createdAt)}
                </span>
                <span>
                  Hoàn <span className="font-medium text-brand">{formatPrice(request.refundAmount)}</span>
                </span>
              </div>
            </Link>
          ))}
          <Pagination page={page} total={total} limit={LIMIT} href={(target) => href({ page: target })} />
        </>
      )}
    </>
  );
}

// Chi tiết: 400 id sai / 403 / 404 → not found
export async function ReturnDetailView({ params, seller }: { params: Promise<{ id: string }>; seller?: boolean }) {
  const { id } = await params;
  const next = `${seller ? '/seller' : ''}/returns/${id}`;
  if (seller) await requireSeller(next);
  const request = await authed(next, (token) => api<ReturnRequest>(`/returns/${id}`, { token, cache: 'no-store' })).catch((error) => {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });
  return <ReturnDetail request={request} seller={seller} />;
}
