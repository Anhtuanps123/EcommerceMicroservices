import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight } from 'lucide-react';
import { getCategories, getProducts, getRecommendations } from '@/lib/catalog';
import { getRecent } from '@/lib/recent';
import { clearRecent } from '@/lib/recent-actions';
import { buttonClass, chipClass } from '@/components/ui';
import { ProductGrid } from '@/components/product-card';
import { LoadMore } from './load-more';
import { RecTabs } from './rec-tabs';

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

      {/* 10.10: mỗi khối tải riêng, lỗi → ẩn khối, không hỏng trang */}
      <Suspense>
        <RecentlyViewed />
      </Suspense>

      <Suspense fallback={<p className="rounded-md bg-surface py-12 text-center text-fg-muted">Đang tải gợi ý...</p>}>
        <ForYou />
      </Suspense>

      <section>
        <SectionHeader title="SẢN PHẨM MỚI" action={{ label: 'Xem tất cả', href: '/search' }} className="rounded-t-md bg-surface" />
        <Suspense fallback={<p className="py-12 text-center text-fg-muted">Đang tải sản phẩm...</p>}>
          <NewProducts />
        </Suspense>
      </section>
    </div>
  );
}

function SectionHeader({ title, action, className, children }: { title: string; action?: { label: string; href: string }; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`flex items-center justify-between gap-4 border-b border-border px-4 py-3 md:px-6 md:py-4 ${className ?? ''}`}>
      <h2 className="text-h3 text-fg-secondary">{title}</h2>
      <span className="flex-1" />
      {children}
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

// Đã xem gần đây: 1 hàng, rỗng / lỗi → ẩn
async function RecentlyViewed() {
  const products = await getRecent().catch(() => []);
  if (!products.length) return null;
  return (
    <section className="rounded-md bg-surface">
      <SectionHeader title="ĐÃ XEM GẦN ĐÂY" action={{ label: 'Xem tất cả', href: '/recent' }}>
        <form action={clearRecent}>
          <button className="text-fg-secondary hover:text-brand">Xoá lịch sử</button>
        </form>
      </SectionHeader>
      <ProductGrid products={products.slice(0, 6)} row className="p-4 md:p-6" />
    </section>
  );
}

// Gợi ý cho bạn: Dành cho bạn (theo danh mục sp đã xem, chưa xem → bán chạy) / Bán chạy / Giảm giá (% giảm ↓, 10.20)
async function ForYou() {
  const recent = await getRecent().catch(() => []);
  const [forYou, bestSelling, onSale] = await Promise.all([
    getRecommendations(recent.map((p) => p.id), 12).catch(() => []),
    getProducts({ sort: 'best_selling', limit: 12 }).then((page) => page.items).catch(() => []),
    getProducts({ onSale: true, sort: 'discount', limit: 12 }).then((page) => page.items).catch(() => []),
  ]);
  const tabs = [
    { label: 'Dành cho bạn', products: forYou },
    { label: 'Bán chạy', products: bestSelling },
    { label: 'Giảm giá', products: onSale },
  ].filter((tab) => tab.products.length);
  if (!tabs.length) return null;
  return (
    <section className="rounded-md bg-surface">
      <SectionHeader title="GỢI Ý CHO BẠN" />
      <RecTabs tabs={tabs.map(({ label, products }) => ({ label, content: <ProductGrid products={products} className="p-4 md:p-6" /> }))} />
    </section>
  );
}
