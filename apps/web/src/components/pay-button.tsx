'use client';

import { useState, useTransition } from 'react';
import { payOrders } from '@/lib/order-actions';
import { PAYMENT_METHOD } from '@/lib/format';
import { Button, cx } from './ui';

type Online = 'VNPAY' | 'MOMO';

// Thanh toán / thanh toán lại đơn online chưa trả; cho đổi sang cổng còn lại
export function PayButton({ orderIds, method, className }: { orderIds: string[]; method: Online; className?: string }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const other: Online = method === 'VNPAY' ? 'MOMO' : 'VNPAY';
  const pay = (gateway: Online) => startTransition(async () => setError((await payOrders(orderIds, gateway))?.error));

  return (
    <>
      {error && <span role="alert" className="basis-full text-caption text-error">{error}</span>}
      <Button className={cx('h-10 px-4 whitespace-nowrap', className)} disabled={pending} onClick={() => pay(method)}>
        {pending ? 'Đang chuyển...' : `Thanh toán qua ${PAYMENT_METHOD[method]}`}
      </Button>
      <Button variant="ghost" className="h-10 border border-border px-4 whitespace-nowrap" disabled={pending} onClick={() => pay(other)}>
        Dùng {PAYMENT_METHOD[other]}
      </Button>
    </>
  );
}
