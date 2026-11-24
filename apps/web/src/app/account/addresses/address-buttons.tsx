'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { deleteAddress, setDefaultAddress } from '@/lib/address-actions';
import type { Address } from '@/lib/types';
import { AddressForm } from '@/components/address-form';
import { Banner, Button, Modal, buttonClass } from '@/components/ui';

// Mở modal thêm (address rỗng) / sửa
export function AddressFormButton({ address, className, children }: { address?: Address; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={address ? className : buttonClass('primary', className)}>
        {children}
      </button>
      {open && (
        <Modal onClose={() => setOpen(false)} className="max-w-160 p-4 md:p-6">
          <AddressForm address={address} onSaved={() => setOpen(false)} onCancel={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

export function SetDefaultButton({ id, disabled }: { id: string; disabled: boolean }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="ghost"
        className="h-9 border border-border px-3 disabled:bg-muted"
        disabled={disabled || pending}
        onClick={() => startTransition(async () => setError((await setDefaultAddress(id)).error))}
      >
        Thiết lập mặc định
      </Button>
      {error && <span className="text-caption text-error">{error}</span>}
    </div>
  );
}

export function DeleteAddressButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteAddress(id);
      setError(result.error);
      if (!result.error) setOpen(false);
    });

  return (
    <>
      <button onClick={() => (setError(undefined), setOpen(true))} className="hover:underline">
        Xoá
      </button>
      {open && (
        <Modal onClose={() => !pending && setOpen(false)}>
          <h2 className="text-h3 text-fg">Xoá địa chỉ?</h2>
          <p className="font-normal text-fg-secondary">Địa chỉ này sẽ bị xoá khỏi sổ địa chỉ. Các đơn đã đặt không bị ảnh hưởng.</p>
          {error && <Banner tone="error">{error}</Banner>}
          <div className="flex justify-end gap-3 *:h-10 *:flex-1 md:*:flex-none">
            <Button variant="ghost" className="border border-border" disabled={pending} onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button className="bg-error hover:bg-error hover:opacity-90" disabled={pending} onClick={remove}>
              {pending ? 'Đang xoá...' : 'Xoá'}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
