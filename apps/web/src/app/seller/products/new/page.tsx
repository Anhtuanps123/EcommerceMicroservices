import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getCategories } from '@/lib/catalog';
import { requireSeller } from '@/lib/session';
import { Breadcrumb } from '@/components/ui';
import { ProductForm } from '../product-form';

export const metadata: Metadata = { title: 'Thêm sản phẩm — MarketHub' };

export default function NewProductPage() {
  return (
    <>
      <Breadcrumb items={[{ label: 'Sản phẩm của tôi', href: '/seller/products' }, { label: 'Thêm sản phẩm' }]} />
      <h1 className="text-h1">Thêm sản phẩm</h1>
      <Suspense fallback={<div className="h-140 rounded-md bg-surface" />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  await requireSeller('/seller/products/new');
  return <ProductForm categories={await getCategories()} />;
}
