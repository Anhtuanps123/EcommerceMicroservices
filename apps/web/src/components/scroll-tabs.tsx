'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from './ui';

// Hàng tab cuộn ngang (< md): tự cuộn tab đang chọn (aria-current) vào giữa
export function ScrollTabs({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  });
  return (
    <nav ref={ref} className={cx('flex overflow-x-auto [scrollbar-width:none]', className)}>
      {children}
    </nav>
  );
}
