import Link from 'next/link';
import { formatDateTime, formatPrice, orderCode, RETURN_STATUS } from '@/lib/format';
import type { ReturnRequest } from '@/lib/types';
import { ReturnButtons } from './return-buttons';
import { Badge } from './ui';

const STEPS = ['REQUESTED', 'APPROVED', 'SHIPPED_BACK', 'RECEIVED', 'REFUNDED'] as const;

// Chi tiết yêu cầu trả hàng (buyer / seller): trạng thái, sản phẩm, lý do + ảnh, tài khoản nhận hoàn, lịch sử
export function ReturnDetail({ request, seller }: { request: ReturnRequest; seller?: boolean }) {
  const status = RETURN_STATUS[request.status];
  const current = STEPS.indexOf(request.status as (typeof STEPS)[number]);
  const orderHref = seller ? `/seller/orders/${request.orderId}` : `/orders/${request.orderId}`;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-h2">
            Trả hàng đơn{' '}
            <Link href={orderHref} className="text-brand hover:underline">
              {orderCode(request.orderId)}
            </Link>
          </h1>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        {request.status === 'REQUESTED' && (
          <p className="text-caption text-fg-muted">Người bán cần xử lý trước {formatDateTime(request.deadline)}, quá hạn yêu cầu được tự động chấp nhận.</p>
        )}
        {request.status === 'REJECTED' ? (
          <p className="rounded-sm bg-page p-3">Lý do từ chối: {request.rejectReason}</p>
        ) : (
          <ol className="grid grid-cols-5 gap-1 text-center text-caption">
            {STEPS.map((step, index) => (
              <li key={step} className={index <= current ? 'font-medium text-brand' : 'text-fg-muted'}>
                <span className={`mb-1 block h-1 rounded-full ${index <= current ? 'bg-brand' : 'bg-border'}`} />
                {RETURN_STATUS[step].label}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-md bg-surface p-4 md:p-6">
        <h2 className="text-h3">Sản phẩm trả</h2>
        {request.items.map(({ id, quantity, orderItem }) => (
          <div key={id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
            <span className="min-w-0">
              <span className="line-clamp-2">{orderItem.name}</span>
              {orderItem.variantLabel && <span className="text-caption text-fg-muted">Phân loại: {orderItem.variantLabel}</span>}
            </span>
            <span className="shrink-0 text-right">
              {formatPrice(orderItem.price)} × {quantity}
            </span>
          </div>
        ))}
        <p className="text-right">
          Số tiền hoàn: <span className="text-price text-brand">{formatPrice(request.refundAmount)}</span>
        </p>
      </section>

      <section className="grid gap-4 rounded-md bg-surface p-4 md:grid-cols-2 md:p-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-h3">Lý do</h2>
          <p className="font-medium">{request.reason}</p>
          {request.description && <p className="whitespace-pre-line text-fg-secondary">{request.description}</p>}
          {request.images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {request.images.map((src) => (
                <a key={src} href={src} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="Ảnh bằng chứng" className="size-20 rounded-sm object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-h3">Hoàn tiền & vận chuyển</h2>
          <p>
            {request.bankName} · {request.bankAccount} · {request.accountHolder}
          </p>
          {request.trackingCode && (
            <p className="text-fg-secondary">
              Gửi trả: {request.carrier} · {request.trackingCode}
            </p>
          )}
          <h3 className="mt-2 font-medium">Lịch sử</h3>
          <ul className="flex flex-col gap-1 text-caption">
            {request.history?.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-3">
                <span>
                  {RETURN_STATUS[entry.status].label}
                  {entry.changedBy === 'SYSTEM' && ' (tự động)'}
                  {entry.note && ` · ${entry.note}`}
                </span>
                <span className="shrink-0 text-fg-muted">{formatDateTime(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <ReturnButtons id={request.id} status={request.status} seller={seller} />
        <Link href={seller ? '/seller/returns' : '/returns'} className="h-10 rounded-sm border border-border bg-surface px-4 leading-10 hover:text-brand">
          Quay lại danh sách
        </Link>
      </div>
    </div>
  );
}
