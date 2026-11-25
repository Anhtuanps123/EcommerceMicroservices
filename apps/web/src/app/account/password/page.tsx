import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/session';
import { PasswordForm } from './password-form';

export const metadata: Metadata = { title: 'Mật khẩu — MarketHub' };

export default function PasswordPage() {
  return (
    <div className="flex justify-center pt-2 pb-6 md:py-12 lg:pt-10 lg:pb-8">
      <section className="flex w-full flex-col gap-4 rounded-md bg-surface px-5 py-6 shadow-card md:w-105 md:p-8">
        <Suspense>
          <Content />
        </Suspense>
      </section>
    </div>
  );
}

async function Content() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account/password');
  return <PasswordForm hasPassword={user.hasPassword} />;
}
