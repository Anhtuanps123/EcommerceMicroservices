'use client';

import { useState, useTransition } from 'react';
import { deleteProduct } from '@/lib/product-actions';
import { Banner, Button } from '@/components/ui';

// Figma: Delete Modal — Huỷ / Xoá
export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteProduct(id);
      setError(result.error);
      if (!result.error) setOpen(false);
    });

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-error hover:underline">
        Xoá
      </button>
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => !pending && setOpen(false)}>
          <div className="flex w-full max-w-110 flex-col gap-4 rounded-md bg-surface p-6 shadow-popover" onClick={(event) => event.stopPropagation()}>
            <h2 className="text-h3">Xoá sản phẩm?</h2>
            <p className="text-fg-secondary">
              <span className="font-medium text-fg">{name}</span> sẽ bị gỡ khỏi gian hàng. Các đơn đã đặt vẫn giữ thông tin sản phẩm.
            </p>
            {error && <Banner tone="error">{error}</Banner>}
            <div className="flex justify-end gap-3 *:flex-1 md:*:flex-none">
              <Button variant="ghost" className="h-10 border border-border" disabled={pending} onClick={() => setOpen(false)}>
                Huỷ
              </Button>
              <Button className="h-10 bg-error hover:bg-error hover:opacity-90" disabled={pending} onClick={remove}>
                {pending ? 'Đang xoá...' : 'Xoá'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
