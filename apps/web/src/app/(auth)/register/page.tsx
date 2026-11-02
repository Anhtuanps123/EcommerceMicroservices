'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { register } from '@/lib/auth-actions';
import { Banner, Button, Field } from '@/components/ui';
import { GoogleButton } from '../google-button';

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, {});

  return (
    <>
      <div>
        <h1 className="text-h1">Đăng ký</h1>
        <p className="mt-2 text-fg-secondary">Tạo tài khoản để mua sắm trên MarketHub</p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        {state.error && <Banner tone="error">{state.error}</Banner>}
        <Field
          label="Họ và tên (không bắt buộc)"
          name="fullName"
          autoComplete="name"
          placeholder="Nguyễn Văn A"
          defaultValue={state.values?.fullName}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="tuan@example.com"
          defaultValue={state.values?.email}
          error={state.fieldErrors?.email}
        />
        <Field
          label="Mật khẩu"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="••••••"
          hint="Tối thiểu 6 ký tự"
        />
        <Button disabled={pending}>{pending ? 'Đang tạo tài khoản...' : 'Đăng ký'}</Button>
        <GoogleButton label="Đăng ký với Google" />
        <p className="text-center text-fg-secondary">
          Đã có tài khoản?{' '}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </>
  );
}
