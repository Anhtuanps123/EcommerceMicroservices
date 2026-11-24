'use client';

import { useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { AddressForm, AddressText } from '@/components/address-form';
import { Button, Modal, cx } from '@/components/ui';
import type { Address } from '@/lib/types';

// list: modal chọn; form: thêm (null) / sửa; fromList: lưu xong quay lại danh sách
type View = { type: 'closed' } | { type: 'list' } | { type: 'form'; address: Address | null; fromList: boolean };

// Figma: Address Card (Checkout) + Address Picker + Address Form
export function AddressSection({ addresses, selected, onSelect }: { addresses: Address[]; selected?: Address; onSelect: (id: string) => void }) {
  const [view, setView] = useState<View>({ type: 'closed' });
  const [choice, setChoice] = useState<string>();

  const openList = () => (setChoice(selected?.id), setView({ type: 'list' }));
  const saved = (address: Address) => {
    if (view.type === 'form' && view.fromList) {
      setChoice(address.id);
      setView({ type: 'list' });
    } else {
      onSelect(address.id);
      setView({ type: 'closed' });
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-md bg-surface px-4 py-4 md:px-6 md:py-5">
      <h2 className="flex items-center gap-2 text-h3 text-brand">
        <MapPin className="size-5" />
        Địa chỉ nhận hàng
      </h2>
      {selected ? (
        <div className="flex items-start gap-4 lg:items-center">
          <AddressText address={selected} inline />
          <button onClick={openList} className="shrink-0 font-medium text-brand hover:underline">
            Thay đổi
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <p className="flex-1 text-fg-secondary">Bạn chưa có địa chỉ nhận hàng. Thêm địa chỉ để tiếp tục đặt hàng.</p>
          <Button variant="secondary" className="h-10" onClick={() => setView({ type: 'form', address: null, fromList: false })}>
            <Plus className="size-4.5" />
            Thêm địa chỉ mới
          </Button>
        </div>
      )}

      {view.type === 'list' && (
        <Modal onClose={() => setView({ type: 'closed' })} className="max-w-140">
          <h2 className="px-6 pt-5 text-h2">Chọn địa chỉ nhận hàng</h2>
          <div className="flex flex-col gap-3 px-6">
            {addresses.map((address) => (
              <label
                key={address.id}
                className={cx(
                  'flex cursor-pointer items-start gap-3 rounded-md border p-4',
                  choice === address.id ? 'border-brand bg-brand-subtle' : 'border-border hover:border-brand',
                )}
              >
                <input
                  type="radio"
                  name="address"
                  className="mt-0.5 size-5 shrink-0 accent-brand"
                  checked={choice === address.id}
                  onChange={() => setChoice(address.id)}
                />
                <AddressText address={address} />
                <button
                  type="button"
                  onClick={() => setView({ type: 'form', address, fromList: true })}
                  className="shrink-0 font-medium text-brand hover:underline"
                >
                  Sửa
                </button>
              </label>
            ))}
            {addresses.length < 10 && (
              <button
                onClick={() => setView({ type: 'form', address: null, fromList: true })}
                className="flex h-11 items-center justify-center gap-2 rounded-md border border-dashed border-brand text-button text-brand hover:bg-brand-subtle"
              >
                <Plus className="size-5" />
                Thêm địa chỉ mới
              </button>
            )}
          </div>
          <div className="flex justify-end gap-3 px-6 pb-6 *:h-11 *:flex-1 md:*:flex-none">
            <Button variant="ghost" className="border border-border md:w-30" onClick={() => setView({ type: 'closed' })}>
              Huỷ
            </Button>
            <Button className="md:w-50" disabled={!choice} onClick={() => (onSelect(choice!), setView({ type: 'closed' }))}>
              Giao đến địa chỉ này
            </Button>
          </div>
        </Modal>
      )}

      {view.type === 'form' && (
        <Modal onClose={() => setView(view.fromList ? { type: 'list' } : { type: 'closed' })} className="max-w-160 p-4 md:p-6">
          <AddressForm
            address={view.address ?? undefined}
            onSaved={saved}
            onCancel={() => setView(view.fromList ? { type: 'list' } : { type: 'closed' })}
          />
        </Modal>
      )}
    </section>
  );
}
