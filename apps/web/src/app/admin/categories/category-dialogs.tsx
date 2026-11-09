'use client';

import { useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { deleteCategory, saveCategory } from '@/lib/category-actions';
import type { Category } from '@/lib/types';
import { Banner, Button, Field } from '@/components/ui';

// Overlay 40% + modal giữa màn (mobile full width - 16px mỗi bên)
function Modal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex w-full max-w-110 flex-col gap-4 rounded-md bg-surface p-6 shadow-popover" onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

const actions = 'flex justify-end gap-3 *:h-10 *:flex-1 md:*:flex-none';

// Figma: Form Modal thêm / sửa (1 field Tên); category rỗng = thêm
export function CategoryFormButton({ category, className, children }: { category?: Category; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const show = () => (setName(category?.name ?? ''), setError(undefined), setOpen(true));
  const close = () => !pending && setOpen(false);
  // Giữ tên đã gõ khi lỗi (409...) → state thay vì form action (React 19 tự reset form)
  const submit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveCategory(category?.id, name);
      setError(result.error);
      if (!result.error) setOpen(false);
    });
  };

  return (
    <>
      <button onClick={show} className={className}>
        {children}
      </button>
      {open && (
        <Modal onClose={close}>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <h2 className="text-h3">{category ? 'Sửa danh mục' : 'Thêm danh mục'}</h2>
            <Field label="Tên danh mục" name="name" required maxLength={100} autoFocus value={name} onChange={(event) => setName(event.target.value)} error={error} />
            <div className={actions}>
              <Button type="button" variant="ghost" className="border border-border" disabled={pending} onClick={close}>
                Huỷ
              </Button>
              <Button className="md:w-30" disabled={pending}>
                {pending ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// Figma: Delete Modal — sản phẩm của danh mục chuyển "Chưa phân loại"
export function DeleteCategoryButton({ category }: { category: Category }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      setError(result.error);
      if (!result.error) setOpen(false);
    });

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-error hover:underline">
        Xoá
      </button>
      {open && (
        <Modal onClose={() => !pending && setOpen(false)}>
          <h2 className="text-h3">Xoá danh mục?</h2>
          <p className="text-fg-secondary">
            Xoá <span className="font-medium text-fg">{category.name}</span>. Các sản phẩm thuộc danh mục này sẽ chuyển sang
            &quot;Chưa phân loại&quot;.
          </p>
          {error && <Banner tone="error">{error}</Banner>}
          <div className={actions}>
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
