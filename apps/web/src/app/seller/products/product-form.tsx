'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { saveProduct } from '@/lib/product-actions';
import type { Category, Product } from '@/lib/types';
import { Banner, Button, Field, buttonClass, cx } from '@/components/ui';

const box = 'w-full rounded-sm border bg-surface px-3 text-body outline-none focus:border-brand';

// Figma: Form thêm / sửa (sửa = điền sẵn)
export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProduct.bind(null, product?.id), {});
  const values = state.values ?? {
    name: product?.name,
    description: product?.description ?? '',
    price: product ? String(Number(product.price)) : '',
    stock: String(product?.stock ?? 0),
    categoryId: product?.categoryId ?? '',
    imageUrl: product?.imageUrl ?? '',
  };
  const [imageUrl, setImageUrl] = useState(values.imageUrl);
  const errors = state.fieldErrors ?? {};

  return (
    // key: điền lại giá trị sau mỗi lần submit lỗi (form React 19 tự reset)
    <form key={JSON.stringify(state)} action={action} className="flex flex-col gap-4 rounded-md bg-surface p-4 md:p-6">
      {state.error && <Banner tone="error">{state.error}</Banner>}
      <Field label="Tên sản phẩm *" name="name" required maxLength={200} defaultValue={values.name} error={errors.name} />
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Mô tả</span>
        <textarea name="description" rows={5} defaultValue={values.description} className={cx(box, 'border-border py-2')} />
      </label>
      {/* < md dọc, md: Giá / Tồn kho / Danh mục 1 hàng, lg: Danh mục xuống dòng */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-2">
        <Field label="Giá (₫) *" name="price" inputMode="decimal" required defaultValue={values.price} error={errors.price} />
        <Field label="Tồn kho" name="stock" inputMode="numeric" defaultValue={values.stock} error={errors.stock} />
        <label className="flex flex-col gap-1.5 lg:col-span-2">
          <span className="font-medium">Danh mục</span>
          <select name="categoryId" defaultValue={values.categoryId} className={cx(box, 'h-10', errors.categoryId ? 'border-error' : 'border-border')}>
            <option value="">Chưa phân loại</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <span className="text-caption text-error">{errors.categoryId}</span>}
        </label>
      </div>
      {/* < md: ảnh xem trước trên ô link */}
      <div className="flex flex-col-reverse gap-4 md:flex-row md:items-end">
        <div className="md:flex-1">
          <Field
            label="Link ảnh"
            name="imageUrl"
            placeholder="https://..."
            defaultValue={values.imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            error={errors.imageUrl}
          />
        </div>
        <div className="flex size-30 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-page text-fg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL ảnh bất kỳ do seller nhập */}
          {imageUrl ? <img src={imageUrl} alt="Xem trước" className="size-full object-cover" /> : <ImageIcon className="size-8" />}
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Link href="/seller/products" className={buttonClass('ghost', 'h-10 flex-1 border border-border md:flex-none')}>
          Huỷ
        </Link>
        <Button className="h-10 flex-1 md:w-40 md:flex-none" disabled={pending}>
          {pending ? 'Đang lưu...' : 'Lưu sản phẩm'}
        </Button>
      </div>
    </form>
  );
}
