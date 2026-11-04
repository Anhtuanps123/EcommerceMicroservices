import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getCategories, getProduct } from '@/lib/catalog';
import { requireSeller } from '@/lib/session';
import { Breadcrumb } from '@/components/ui';
import { ProductForm } from '../../product-form';

export const metadata: Metadata = { title: 'Sửa sản phẩm — MarketHub' };

export default function EditProductPage({ params }: PageProps<'/seller/products/[id]/edit'>) {
  return (
    <>
      <Breadcrumb items={[{ label: 'Sản phẩm của tôi', href: '/seller/products' }, { label: 'Sửa sản phẩm' }]} />
      <h1 className="text-h1">Sửa sản phẩm</h1>
      <Suspense fallback={<div className="h-140 rounded-md bg-surface" />}>
        <EditProduct params={params} />
      </Suspense>
    </>
  );
}

async function EditProduct({ params }: Pick<PageProps<'/seller/products/[id]/edit'>, 'params'>) {
  const { id } = await params;
  const user = await requireSeller(`/seller/products/${id}/edit`);
  const [product, categories] = await Promise.all([getProduct(id), getCategories()]);
  // Sp người khác (ADMIN sửa được mọi sp)
  if (!product || (product.sellerId !== user.id && user.role !== 'ADMIN')) notFound();
  return <ProductForm product={product} categories={categories} />;
}
