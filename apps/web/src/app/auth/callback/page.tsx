'use client';

import { startTransition, useEffect, useRef } from 'react';
import { googleSession } from '@/lib/auth-actions';

// Google OAuth: Gateway redirect về /auth/callback#token=... (fragment không gửi lên server)
export default function GoogleCallbackPage() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(location.hash.slice(1)).get('token') ?? '';
    history.replaceState(null, '', location.pathname);
    startTransition(() => googleSession(token));
  }, []);

  return <p className="py-20 text-center text-fg-secondary">Đang đăng nhập với Google...</p>;
}
