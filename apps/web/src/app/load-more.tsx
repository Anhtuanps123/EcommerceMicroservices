'use client';

import { useState } from 'react';
import { api, query } from '@/lib/api';
import type { Paged, Product } from '@/lib/types';
import { ProductCard } from '@/components/product-card';
import { Button } from '@/components/ui';

// "Xem thêm sản phẩm": gọi trang kế tiếp từ trình duyệt, nối vào lưới
export function LoadMore({ initial, total, limit }: { initial: Product[]; total: number; limit: number }) {
  const [products, setProducts] = useState(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function loadMore() {
    setLoading(true);
    setError(false);
    try {
      const next = await api<Paged<Product>>(`/products${query({ page: page + 1, limit })}`);
      setPage(page + 1);
      // Bỏ trùng nếu có sản phẩm mới chen vào đầu danh sách giữa 2 lần gọi
      setProducts((current) => [...current, ...next.items.filter((item) => !current.some((product) => product.id === item.id))]);
    } catch {
      setError(true);
    }
    setLoading(false);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 py-4 md:grid-cols-4 md:py-6 lg:grid-cols-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      {page * limit < total && (
        <div className="flex flex-col items-center gap-2">
          {error && <p className="text-error">Không tải được sản phẩm, thử lại.</p>}
          <Button variant="ghost" className="h-10 w-full border md:w-80 border-border bg-surface" disabled={loading} onClick={loadMore}>
            {loading ? 'Đang tải...' : 'Xem thêm sản phẩm'}
          </Button>
        </div>
      )}
    </>
  );
}
