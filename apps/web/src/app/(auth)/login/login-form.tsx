'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useActionState } from 'react';
import { login } from '@/lib/auth-actions';
import { Banner, Button, Field } from '@/components/ui';
import { GoogleButton } from '../google-button';

export function LoginForm() {
  const searchParams = useSearchParams();
  const [state, action, pending] = useActionState(login, {});
  const error = state.error ?? (searchParams.get('error') === 'google' ? 'Đăng nhập Google thất bại, thử lại.' : undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      {error && <Banner tone="error">{error}</Banner>}
      <input type="hidden" name="next" value={searchParams.get('next') ?? '/'} />
      <Field
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="tuan@example.com"
        defaultValue={state.values?.email}
      />
      <Field label="Mật khẩu" name="password" type="password" required autoComplete="current-password" placeholder="••••••" />
      <Link href="/forgot-password" className="self-end font-medium text-brand hover:underline">
        Quên mật khẩu?
      </Link>
      <Button disabled={pending}>{pending ? 'Đang đăng nhập...' : 'Đăng nhập'}</Button>
      <GoogleButton label="Đăng nhập với Google" />
      <p className="text-center text-fg-secondary">
        Chưa có tài khoản?{' '}
        <Link href="/register" className="font-medium text-brand hover:underline">
          Đăng ký
        </Link>
      </p>
    </form>
  );
}
