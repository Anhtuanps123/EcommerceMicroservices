import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { User as UserIcon } from 'lucide-react';
import { becomeSeller, logout } from '@/lib/auth-actions';
import { getCurrentUser } from '@/lib/session';
import { Badge, buttonClass } from '@/components/ui';

export const metadata: Metadata = { title: 'Tài khoản — MarketHub' };

const roleLabels = { BUYER: 'Người mua', SELLER: 'Người bán', ADMIN: 'Quản trị viên' };

export default function AccountPage() {
  return (
    <div className="flex flex-col gap-6 pt-2 pb-4">
      <h1 className="text-h1">Tài khoản của tôi</h1>
      <Suspense fallback={<div className="h-60 rounded-md bg-surface shadow-card" />}>
        <Profile />
      </Suspense>
      <p className="text-caption text-fg-muted">
        Đổi mật khẩu dùng luồng Quên mật khẩu (gửi link đặt lại). Tài khoản chỉ đăng nhập Google chưa có mật khẩu: đặt
        mật khẩu qua cùng luồng.
      </p>
    </div>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account');

  const rows = [
    ['Họ tên', user.fullName ?? '—'],
    ['Email', user.email],
    ['Vai trò', <Badge key="role">{roleLabels[user.role]}</Badge>],
    ['Ngày tham gia', new Date(user.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })],
  ];

  return (
    // < md: dọc, nút: Primary full width + hàng 2 nút
    <section className="flex flex-col gap-5 rounded-md bg-surface p-5 shadow-card md:flex-row md:gap-8 md:p-8">
      <div className="flex size-18 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand md:size-24">
        <UserIcon className="size-8 md:size-10" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h2 className="text-h2">{user.fullName ?? user.email}</h2>
        {rows.map(([label, value]) => (
          <div key={label as string} className="flex items-center">
            <span className="w-27.5 shrink-0 text-fg-secondary md:w-35">{label}</span>
            <span className="min-w-0 font-medium break-words">{value}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:flex md:w-45 md:shrink-0 md:flex-col">
        {user.role === 'BUYER' ? (
          <form action={becomeSeller} className="col-span-2">
            <button className={buttonClass('primary', 'h-10 w-full')}>Trở thành người bán</button>
          </form>
        ) : (
          <Link href="/seller/products" className={buttonClass('primary', 'col-span-2 h-10')}>
            Kênh người bán
          </Link>
        )}
        <Link href="/forgot-password" className={buttonClass('secondary', 'h-10')}>
          Đổi mật khẩu
        </Link>
        <form action={logout}>
          <button className={buttonClass('ghost', 'h-10 w-full border border-border')}>Đăng xuất</button>
        </form>
      </div>
    </section>
  );
}
