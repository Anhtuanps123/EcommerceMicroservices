import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight } from 'lucide-react';
import { getCategories, getProducts } from '@/lib/catalog';
import { buttonClass, chipClass } from '@/components/ui';
import { LoadMore } from './load-more';

const HOME_LIMIT = 18;

export default function Home() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Hero: nội dung tĩnh; mobile chỉ banner chính, tablet 2 banner phụ 1 hàng dưới */}
      <section className="flex flex-col gap-2 lg:h-60 lg:flex-row">
        <div className="flex flex-col justify-center gap-3 rounded-md bg-linear-to-r from-brand to-[#ff944d] p-5 text-on-brand md:h-50 md:gap-4 md:px-8 lg:h-auto lg:flex-2 lg:px-12">
          <h1 className="text-h1 lg:text-display">Mua sắm từ hàng trăm người bán</h1>
          <p>Sản phẩm mới mỗi ngày, cập nhật đơn hàng theo thời gian thực.</p>
          <Link href="/search" className={buttonClass('secondary', 'h-10 self-start bg-brand-subtle')}>
            Khám phá ngay
          </Link>
        </div>
        <div className="hidden gap-2 md:flex lg:flex-1 lg:flex-col">
          {[
            ['Trở thành người bán', 'Đăng sản phẩm, quản lý đơn hàng dễ dàng', '/seller/products'],
            ['Theo dõi đơn realtime', 'Nhận thông báo ngay khi đơn đổi trạng thái', '/orders'],
          ].map(([title, subtitle, href]) => (
            <Link key={href} href={href} className="flex flex-1 flex-col justify-center gap-1 rounded-md bg-brand-subtle px-6 py-4 hover:opacity-90">
              <span className="text-h3 text-brand">{title}</span>
              <span className="text-caption text-fg-secondary">{subtitle}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-md bg-surface">
        <SectionHeader title="DANH MỤC" />
        <div className="flex gap-3 overflow-x-auto p-4 md:flex-wrap md:p-6">
          <Suspense fallback={<div className="h-9.5" />}>
            <Categories />
          </Suspense>
        </div>
      </section>

      <section>
        <SectionHeader title="SẢN PHẨM MỚI" action={{ label: 'Xem tất cả', href: '/search' }} className="rounded-t-md bg-surface" />
        <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải sản phẩm...</p>}>
          <NewProducts />
        </Suspense>
      </section>
    </div>
  );
}

function SectionHeader({ title, action, className }: { title: string; action?: { label: string; href: string }; className?: string }) {
  return (
    <div className={`flex items-center justify-between border-b border-border px-4 py-3 md:px-6 md:py-4 ${className ?? ''}`}>
      <h2 className="text-h3 text-fg-secondary">{title}</h2>
      {action && (
        <Link href={action.href} className="flex items-center gap-1 font-medium text-brand hover:underline">
          {action.label}
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

async function Categories() {
  const categories = await getCategories();
  return (
    <>
      <Link href="/search" className={chipClass(true)}>
        Tất cả
      </Link>
      {categories.map((category) => (
        <Link key={category.id} href={`/search?categoryId=${category.id}`} className={chipClass()}>
          {category.name}
        </Link>
      ))}
    </>
  );
}

async function NewProducts() {
  const { items, total } = await getProducts({ limit: HOME_LIMIT });
  if (!items.length) return <p className="rounded-b-md bg-surface py-12 text-center text-fg-secondary">Chưa có sản phẩm nào.</p>;
  return <LoadMore initial={items} total={total} limit={HOME_LIMIT} />;
}
