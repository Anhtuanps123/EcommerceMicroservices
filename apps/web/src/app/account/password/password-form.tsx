'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { changePassword } from '@/lib/auth-actions';
import { Banner, Button, Field, buttonClass } from '@/components/ui';

// hasPassword = false: tài khoản chỉ đăng nhập Google → đặt mật khẩu lần đầu (không có ô mật khẩu hiện tại)
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(changePassword, {});
  const title = hasPassword ? 'Đổi mật khẩu' : 'Đặt mật khẩu';

  if (state.done)
    return (
      <>
        <h1 className="text-h2">{hasPassword ? 'Đổi mật khẩu thành công' : 'Đặt mật khẩu thành công'}</h1>
        <Banner tone="success">
          {hasPassword ? 'Mật khẩu đã được cập nhật.' : 'Từ giờ bạn có thể đăng nhập bằng email và mật khẩu này.'}
        </Banner>
        <Link href="/account" className={buttonClass()}>
          Về tài khoản
        </Link>
      </>
    );

  return (
    <>
      <div>
        <h1 className="text-h1">{title}</h1>
        <p className="mt-2 text-fg-secondary">
          {hasPassword ? 'Nhập mật khẩu hiện tại và mật khẩu mới.' : 'Tài khoản đăng nhập bằng Google chưa có mật khẩu.'}
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        {state.error && <Banner tone="error">{state.error}</Banner>}
        {hasPassword && (
          <Field
            label="Mật khẩu hiện tại"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            error={state.fieldErrors?.currentPassword}
          />
        )}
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
        <Button disabled={pending}>{pending ? 'Đang cập nhật...' : title}</Button>
        <Link href="/account" className="text-center text-fg-secondary hover:text-brand">
          Huỷ
        </Link>
      </form>
    </>
  );
}
