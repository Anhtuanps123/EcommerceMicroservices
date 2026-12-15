import Link from 'next/link';
import { Suspense } from 'react';
import { ShoppingBag, ShoppingCart, User as UserIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { readGuestCart } from '@/lib/guest-cart';
import { getCurrentUser, getToken } from '@/lib/session';
import type { Cart, ChatUnread } from '@/lib/types';
import { SearchBox, SearchForm } from './search-box';
import { UserMenu } from './user-menu';
import { Realtime } from './realtime';

// Header (Figma: Header State=Guest / Logged in), Bell = thông báo realtime
// Mobile: 2 hàng (logo + icon / ô tìm kiếm), ≥ md: 1 hàng, ≥ lg: hiện tên user / Đăng ký | Đăng nhập
export function Header() {
  return (
    <header className="bg-brand px-4 py-3 text-on-brand md:px-6 md:py-4">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-4 gap-y-3 lg:gap-x-6">
        <Link href="/" className="flex items-center gap-2 text-2xl font-semibold">
          <ShoppingBag className="size-8" />
          MarketHub
        </Link>
        {/* useSearchParams → Suspense; fallback = form trống cùng kích thước */}
        <div className="order-last w-full md:order-none md:w-auto md:flex-1">
          <Suspense fallback={<SearchForm />}>
            <SearchBox />
          </Suspense>
        </div>
        <Link href="/cart" className="relative ml-auto flex size-10 items-center justify-center md:ml-0" aria-label="Giỏ hàng">
          <ShoppingCart className="size-7" />
          <Suspense>
            <CartCount />
          </Suspense>
        </Link>
        {/* Đọc cookie → phải nằm trong Suspense (cacheComponents), phần còn lại của Header vẫn static */}
        <Suspense fallback={<div className="w-6 lg:w-40" />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}

async function Account() {
  const [user, token] = await Promise.all([getCurrentUser(), getToken()]);
  const unread = token ? await api<ChatUnread>('/chat/unread', { token }).catch(() => null) : null;
  if (!user || !token)
    return (
      <>
        <Link href="/login" className="hover:opacity-80 lg:hidden" aria-label="Đăng nhập">
          <UserIcon className="size-6" />
        </Link>
        <div className="hidden items-center gap-2 font-medium lg:flex">
          <Link href="/register" className="hover:opacity-80">Đăng ký</Link>
          <span className="opacity-60">|</span>
          <Link href="/login" className="hover:opacity-80">Đăng nhập</Link>
        </div>
      </>
    );
  return (
    <div className="flex items-center gap-3">
      {/* Đăng xuất → unmount → disconnect; đổi token (become-seller) → kết nối lại */}
      <Realtime key={token} token={token} userId={user.id} chatUnread={unread ?? { buyer: 0, seller: 0, total: 0 }} />
      <UserMenu user={user} />
    </div>
  );
}

// Số dòng trong giỏ (cập nhật khi Server Action giỏ gọi refresh())
async function CartCount() {
  const token = await getToken();
  const count = token ? ((await api<Cart>('/cart', { token }).catch(() => null))?.items.length ?? 0) : (await readGuestCart()).length;
  if (!count) return null;
  return (
    <span className="absolute -top-0.5 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-brand bg-surface px-1 text-[11px] font-semibold text-brand">
      {count > 99 ? '99+' : count}
    </span>
  );
}
