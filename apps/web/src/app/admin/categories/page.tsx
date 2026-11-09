import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Plus, Tags } from 'lucide-react';
import { getCategories } from '@/lib/catalog';
import { requireAdmin } from '@/lib/session';
import { EmptyState, buttonClass, cx } from '@/components/ui';
import { CategoryFormButton, DeleteCategoryButton } from './category-dialogs';

export const metadata: Metadata = { title: 'Quản lý danh mục — MarketHub' };

// < md ẩn cột Ngày tạo
const GRID = 'grid grid-cols-[1fr_auto] items-center gap-4 px-4 md:grid-cols-[1fr_160px_120px] md:px-6';

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải danh mục...</p>}>
      <CategoryList />
    </Suspense>
  );
}

async function CategoryList() {
  await requireAdmin('/admin/categories');
  const categories = await getCategories();
  const addButton = (
    <CategoryFormButton className={buttonClass('primary', 'h-10 shrink-0')}>
      <Plus className="size-5" />
      <span>
        Thêm<span className="hidden md:inline"> danh mục</span>
      </span>
    </CategoryFormButton>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-h1">Quản lý danh mục</h1>
          <p className="text-fg-secondary">{categories.length} danh mục</p>
        </div>
        {addButton}
      </div>

      <section className="rounded-md bg-surface">
        {!categories.length ? (
          <EmptyState icon={Tags} title="Chưa có danh mục" description="Thêm danh mục để người bán phân loại sản phẩm." />
        ) : (
          <>
            <div className={cx(GRID, 'py-4 text-fg-secondary')}>
              <span>Tên danh mục</span>
              <span className="hidden md:block">Ngày tạo</span>
              <span className="text-right">Thao tác</span>
            </div>
            {categories.map((category) => (
              <div key={category.id} className={cx(GRID, 'border-t border-border py-3')}>
                <span className="min-w-0 break-words">{category.name}</span>
                <span className="hidden text-fg-secondary md:block">
                  {category.createdAt && new Date(category.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </span>
                <span className="flex justify-end gap-3">
                  <CategoryFormButton category={category} className="text-brand hover:underline">
                    Sửa
                  </CategoryFormButton>
                  <DeleteCategoryButton category={category} />
                </span>
              </div>
            ))}
          </>
        )}
      </section>
    </>
  );
}
