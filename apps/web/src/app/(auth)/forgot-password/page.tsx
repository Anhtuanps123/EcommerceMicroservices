'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { forgotPassword } from '@/lib/auth-actions';
import { Banner, Button, Field, buttonClass } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(forgotPassword, {});

  // API luôn 200 (chống dò email) → luôn báo "nếu email đã đăng ký"
  if (state.done)
    return (
      <form action={action} className="flex flex-col gap-4">
        <h1 className="text-h2">Kiểm tra email của bạn</h1>
        <Banner tone="success">
          Nếu email {state.values?.email} đã đăng ký, link đặt lại mật khẩu đã được gửi. Link hết hạn sau 15 phút.
        </Banner>
        <Link href="/login" className={buttonClass('secondary')}>
          Quay lại đăng nhập
        </Link>
        <p className="text-center text-fg-secondary">
          Chưa nhận được?{' '}
          <input type="hidden" name="email" value={state.values?.email} />
          <button disabled={pending} className="font-medium text-brand hover:underline">
            {pending ? 'Đang gửi...' : 'Gửi lại'}
          </button>
        </p>
      </form>
    );

  return (
    <>
      <div>
        <h1 className="text-h1">Quên mật khẩu</h1>
        <p className="mt-2 text-fg-secondary">
          Nhập email đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu (hiệu lực 15 phút).
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        {state.error && <Banner tone="error">{state.error}</Banner>}
        <Field
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="tuan@example.com"
          defaultValue={state.values?.email}
        />
        <Button disabled={pending}>{pending ? 'Đang gửi...' : 'Gửi link đặt lại'}</Button>
        <Link href="/login" className="text-center font-medium text-brand hover:underline">
          ‹ Quay lại đăng nhập
        </Link>
      </form>
    </>
  );
}
