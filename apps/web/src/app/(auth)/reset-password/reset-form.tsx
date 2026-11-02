'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useActionState } from 'react';
import { resetPassword } from '@/lib/auth-actions';
import { Banner, Button, Field, buttonClass } from '@/components/ui';

// Mở từ link trong email: /reset-password?token=...
export function ResetForm() {
  const token = useSearchParams().get('token');
  const [state, action, pending] = useActionState(resetPassword, {});

  if (!token || state.expired)
    return (
      <>
        <h1 className="text-h2">Link đã hết hạn</h1>
        <Banner tone="error">Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn (15 phút).</Banner>
        <Link href="/forgot-password" className={buttonClass()}>
          Gửi lại link mới
        </Link>
      </>
    );

  if (state.done)
    return (
      <>
        <h1 className="text-h2">Đổi mật khẩu thành công</h1>
        <Banner tone="success">Mật khẩu đã được cập nhật. Hãy đăng nhập lại bằng mật khẩu mới.</Banner>
        <Link href="/login" className={buttonClass()}>
          Đăng nhập
        </Link>
      </>
    );

  return (
    <>
      <div>
        <h1 className="text-h1">Đặt lại mật khẩu</h1>
        <p className="mt-2 text-fg-secondary">Tạo mật khẩu mới cho tài khoản của bạn.</p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        {state.error && <Banner tone="error">{state.error}</Banner>}
        <input type="hidden" name="token" value={token} />
        <Field
          label="Mật khẩu mới"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="••••••••"
          hint="Tối thiểu 6 ký tự"
          error={state.fieldErrors?.password}
        />
        <Field
          label="Nhập lại mật khẩu"
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••"
          error={state.fieldErrors?.confirm}
        />
        <Button disabled={pending}>{pending ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</Button>
      </form>
    </>
  );
}
