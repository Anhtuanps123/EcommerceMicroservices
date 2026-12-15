import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Check, Clock, X } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { awaitingPayment, formatPrice, orderCode, PAYMENT_METHOD } from '@/lib/format';
import { authed } from '@/lib/session';
import type { Order, Payment } from '@/lib/types';
import { PayButton } from '@/components/pay-button';
import { buttonClass, cx } from '@/components/ui';

export const metadata: Metadata = { title: 'Kết quả thanh toán — MarketHub' };

export default function PaymentResultPage(props: PageProps<'/checkout/payment-result/[gateway]'>) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang xác nhận thanh toán...</p>}>
      <PaymentResult {...props} />
    </Suspense>
  );
}

const VIEW = {
  PAID: { icon: Check, tone: 'bg-success-subtle text-success', title: 'Thanh toán thành công', body: 'Người bán sẽ xác nhận đơn của bạn.' },
  REFUND_REQUIRED: { icon: Clock, tone: 'bg-warning-subtle text-warning', title: 'Đã nhận thanh toán, đơn không còn hiệu lực', body: 'Đơn đã huỷ hoặc quá hạn trước khi nhận tiền. Khoản thanh toán sẽ được hoàn lại.' },
  PENDING: { icon: Clock, tone: 'bg-warning-subtle text-warning', title: 'Đang chờ kết quả thanh toán', body: 'Cổng thanh toán chưa trả kết quả. Tải lại trang sau ít giây.' },
  FAILED: { icon: X, tone: 'bg-error-subtle text-error', title: 'Thanh toán chưa thành công', body: 'Giao dịch bị huỷ hoặc lỗi. Bạn có thể thanh toán lại trước khi đơn hết hạn.' },
};

// Return URL của VNPay / MoMo: gửi nguyên tham số đã ký cho Order Service kiểm chữ ký + ghi nhận (idempotent, tải lại trang an toàn)
async function PaymentResult({ params, searchParams }: PageProps<'/checkout/payment-result/[gateway]'>) {
  const { gateway } = await params;
  if (gateway !== 'vnpay' && gateway !== 'momo') notFound();
  const query = Object.fromEntries(Object.entries(await searchParams).map(([key, value]) => [key, String(Array.isArray(value) ? value[0] : value ?? '')]));
  const result = await api<Payment>(`/payments/return/${gateway}`, { method: 'POST', body: JSON.stringify(query) }).catch((error: unknown) => ({ error: errorMessage(error) }));

  if ('error' in result)
    return (
      <Box icon={X} tone="bg-error-subtle text-error" title="Không xác nhận được giao dịch" body={result.error}>
        <Link href="/orders" className={buttonClass('primary', 'h-11 md:w-45')}>Xem đơn hàng</Link>
      </Box>
    );

  const orders = (await authed('/orders', (token) => Promise.all(result.orderIds.map((id) => api<Order>(`/orders/${id}`, { token }).catch(() => null))))).filter((order) => order !== null);
  const unpaid = orders.filter(awaitingPayment);
  const view = VIEW[result.status];
  return (
    <Box icon={view.icon} tone={view.tone} title={view.title} body={`${PAYMENT_METHOD[result.method]} · ${formatPrice(result.amount)}. ${view.body}`}>
      <div className="w-full rounded-md border border-border">
        {orders.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`} className="flex items-center justify-between gap-4 border-border px-4 py-3 not-first:border-t hover:bg-muted">
            <span className="font-medium">Đơn {orderCode(order.id)}</span>
            <span className="text-price text-brand">{formatPrice(order.total)}</span>
          </Link>
        ))}
      </div>
      <div className="flex w-full flex-wrap justify-center gap-3 pt-2">
        {result.status !== 'PAID' && !!unpaid.length && result.method !== 'COD' && <PayButton orderIds={unpaid.map((order) => order.id)} method={result.method} />}
        <Link href="/orders" className={buttonClass(result.status === 'PAID' ? 'primary' : 'ghost', 'h-10 border border-border px-4 md:w-45')}>Xem đơn hàng</Link>
      </div>
    </Box>
  );
}

function Box({ icon: Icon, tone, title, body, children }: { icon: typeof Check; tone: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-180 flex-col items-center gap-4 rounded-md bg-surface p-5 text-center md:p-8">
      <div className={cx('flex size-18 items-center justify-center rounded-full', tone)}>
        <Icon className="size-10" />
      </div>
      <h1 className="text-h1">{title}</h1>
      <p className="text-fg-secondary">{body}</p>
      {children}
    </section>
  );
}
