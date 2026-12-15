'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useOptimistic, useReducer, useState, useTransition, type MouseEvent } from 'react';
import { Heart } from 'lucide-react';
import { likedIds, setLiked } from '@/lib/wishlist-actions';
import { cx } from './ui';

// Danh sách đã thích dùng chung mọi nút trên trang: tải 1 lần / lần chuyển trang (sau login, đổi trang → đúng trạng thái)
let liked = new Set<string>();
let loadedFor: string | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function load(pathname: string) {
  if (loadedFor === pathname) return;
  loadedFor = pathname;
  void likedIds().then((ids) => {
    liked = new Set(ids);
    emit();
  });
}

export function LikeButton({ productId, label, className }: { productId: string; label?: boolean; className?: string }) {
  const pathname = usePathname();
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [pending, startTransition] = useTransition();
  const [isLiked, setOptimistic] = useOptimistic(liked.has(productId));
  const [error, setError] = useState<string>();

  useEffect(() => {
    listeners.add(rerender);
    load(pathname);
    return () => void listeners.delete(rerender);
  }, [pathname]);

  // Hiện ♥ tạm trong lúc chờ (useOptimistic tự bỏ khi xong / chuyển sang login); chỉ ghi danh sách chung khi API thành công
  const toggle = (event: MouseEvent) => {
    event.preventDefault();
    const next = !isLiked;
    loadedFor = undefined; // redirect login thì action không trả về → quay lại trang sẽ tải lại danh sách
    setError(undefined);
    startTransition(async () => {
      setOptimistic(next);
      const result = await setLiked(productId, next, pathname);
      if (!result) return;
      if (result.error) {
        setError(result.error);
        setTimeout(() => setError(undefined), 4000);
        return;
      }
      liked = new Set(liked);
      if (next) liked.add(productId);
      else liked.delete(productId);
      emit();
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={isLiked}
      aria-label={isLiked ? 'Bỏ yêu thích' : 'Yêu thích'}
      className={cx('flex items-center gap-2 transition hover:text-brand', isLiked ? 'text-brand' : 'text-fg-secondary', className)}
    >
      <Heart className={cx('size-5', isLiked && 'fill-current')} />
      {label && <span>{isLiked ? 'Đã thích' : 'Yêu thích'}</span>}
      {error && (
        <span role="alert" className="absolute top-full right-0 z-10 mt-1 w-max max-w-48 rounded-sm bg-fg px-2 py-1 text-left text-caption text-surface shadow-popover">
          {error}
        </span>
      )}
    </button>
  );
}
