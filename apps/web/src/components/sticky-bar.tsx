import type { ReactNode } from 'react';

// Thanh dính đáy chỉ trên mobile (< md); spacer (class chiều cao, vd 'h-18') giữ chỗ để không che nội dung cuối trang
export function StickyBar({ spacer, children }: { spacer: string; children: ReactNode }) {
  return (
    <>
      <div className={`${spacer} md:hidden`} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-surface px-4 py-3 shadow-[0_-2px_8px_rgb(0_0_0/0.1)] md:hidden">
        {children}
      </div>
    </>
  );
}
