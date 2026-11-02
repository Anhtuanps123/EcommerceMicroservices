import Link from 'next/link';
import { Suspense } from 'react';
import { Bell, ShoppingBag, ShoppingCart } from 'lucide-react';
import { getCurrentUser } from '@/lib/session';
import { SearchBox, SearchForm } from './search-box';
import { UserMenu } from './user-menu';

// Header (Figma: Header State=Guest / Logged in). Số lượng giỏ, thông báo: làm ở 7.4 / 7.6
export function Header() {
  return (
    <header className="bg-brand px-6 py-4 text-on-brand">
      <div className="mx-auto flex max-w-page items-center gap-6">
        <Link href="/" className="flex items-center gap-2 text-2xl font-semibold">
          <ShoppingBag className="size-8" />
          MarketHub
        </Link>
        {/* useSearchParams → Suspense; fallback = form trống cùng kích thước */}
        <Suspense fallback={<SearchForm />}>
          <SearchBox />
        </Suspense>
        <Link href="/cart" className="flex size-10 items-center justify-center" aria-label="Giỏ hàng">
          <ShoppingCart className="size-7" />
        </Link>
        {/* Đọc cookie → phải nằm trong Suspense (cacheComponents), phần còn lại của Header vẫn static */}
        <Suspense fallback={<div className="w-40" />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}

async function Account() {
  const user = await getCurrentUser();
  if (!user)
    return (
      <div className="flex items-center gap-2 font-medium">
        <Link href="/register" className="hover:opacity-80">Đăng ký</Link>
        <span className="opacity-60">|</span>
        <Link href="/login" className="hover:opacity-80">Đăng nhập</Link>
      </div>
    );
  return (
    <div className="flex items-center gap-3">
      <Bell className="size-6" />
      <UserMenu user={user} />
    </div>
  );
}
