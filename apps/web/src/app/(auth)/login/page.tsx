import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Đăng nhập — MarketHub' };

export default function LoginPage() {
  return (
    <>
      <div>
        <h1 className="text-h1">Đăng nhập</h1>
        <p className="mt-2 text-fg-secondary">Mua sắm từ nhiều người bán trên MarketHub</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
