'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { RotateCcw } from 'lucide-react';
import { reorder } from '@/lib/order-actions';
import type { ReorderResult } from '@/lib/types';
import { Button, cx } from './ui';

// Mua lại đơn đã giao / đã huỷ: đủ hàng → sang giỏ; có item bị bỏ qua → báo lý do + link giỏ
export function ReorderButton({ orderId, className }: { orderId: string; className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ReorderResult>();
  const [error, setError] = useState<string>();

  const submit = () =>
    startTransition(async () => {
      setError(undefined);
      const response = await reorder(orderId, pathname);
      if (!response) return; // đã chuyển sang login
      if (response.error) return setError(response.error);
      if (response.result && !response.result.skipped.length) return router.push('/cart');
      setResult(response.result);
    });

  return (
    <>
      <Button variant="primary" disabled={pending} onClick={submit} className={cx('h-10 flex-1 px-4 whitespace-nowrap md:flex-none', className)}>
        <RotateCcw className="size-4" />
        {pending ? 'Đang thêm...' : 'Mua lại'}
      </Button>
      {(result || error) && (
        <div role="status" className="basis-full rounded-sm border border-border bg-warning-subtle px-3 py-2 text-caption">
          {error ? (
            <span className="text-error">{error}</span>
          ) : (
            result && (
              <>
                <p>
                  {result.added.length ? `Đã thêm ${result.added.length} sản phẩm vào giỏ. ` : 'Không thêm được sản phẩm nào. '}
                  {result.added.length > 0 && (
                    <Link href="/cart" className="text-brand hover:underline">
                      Xem giỏ hàng ›
                    </Link>
                  )}
                </p>
                <ul className="mt-1 list-disc pl-5 text-fg-secondary">
                  {result.skipped.map((item) => (
                    <li key={item.productId + item.name}>
                      {item.name}: {item.reason}
                    </li>
                  ))}
                </ul>
              </>
            )
          )}
        </div>
      )}
    </>
  );
}
