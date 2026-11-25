'use client';

import { useState, useTransition } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { createReview, uploadReviewImages } from '@/lib/review-actions';
import type { OrderItem } from '@/lib/types';
import { Stars } from './stars';
import { Banner, Button, buttonClass } from './ui';

const LABELS = ['', 'Tệ', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Tuyệt vời'];

// Figma 71:8255: modal đánh giá 1 item (sao, nội dung, tối đa 5 URL ảnh, ẩn tên)
export function ReviewButton({ item }: { item: OrderItem }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<Array<{ file: File; url: string }>>([]);
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const show = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setError(undefined);
    setOpen(true);
  };

  const submit = () => {
    startTransition(async () => {
      const body = new FormData();
      files.forEach((item) => body.append('files', item.file));
      const upload = await uploadReviewImages(pathname, body);
      if (upload.error) return setError(upload.error);
      const result = await createReview(pathname, { orderItemId: item.id, rating, content, images: upload.urls ?? [], anonymous });
      if (result.error) setError(result.error);
      else {
        files.forEach((item) => URL.revokeObjectURL(item.url));
        setFiles([]);
        setOpen(false);
      }
    });
  };

  const addFiles = (selected: FileList | null) => {
    const next = Array.from(selected ?? []);
    if (files.length + next.length > 5) return setError('Tối đa 5 ảnh.');
    if (next.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024))
      return setError('Chỉ nhận JPG/PNG/WebP, tối đa 5MB mỗi ảnh.');
    setError(undefined);
    setFiles((current) => [...current, ...next.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={buttonClass('secondary', 'h-8 px-3 text-caption')} onClick={show}>
        Đánh giá
      </button>
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => !pending && setOpen(false)}>
          <div className="flex max-h-full w-full max-w-130 flex-col gap-4 overflow-y-auto rounded-md bg-surface p-6 shadow-popover" onClick={(event) => event.stopPropagation()}>
            <h2 className="text-h3">Đánh giá sản phẩm</h2>
            <p className="text-fg-secondary">
              {item.name}
              {item.variantLabel && <span className="block text-caption text-fg-muted">Phân loại: {item.variantLabel}</span>}
            </p>
            {error && <Banner tone="error">{error}</Banner>}
            <div className="flex items-center gap-3">
              <Stars rating={rating} size="size-7" onSelect={setRating} />
              <span className="text-warning">{LABELS[rating]}</span>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-medium">Nội dung <span className="text-caption font-normal text-fg-muted">{content.length}/1000</span></span>
              <textarea
                value={content}
                maxLength={1000}
                rows={4}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Chia sẻ cảm nhận về sản phẩm"
                className="w-full rounded-sm border border-border px-3 py-2 outline-none focus:border-brand"
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="font-medium">Ảnh (tối đa 5 ảnh, JPG/PNG/WebP ≤ 5MB)</span>
              <label className={buttonClass('secondary', 'h-10 w-fit cursor-pointer')}>
                <ImagePlus className="size-4" /> Thêm ảnh
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => addFiles(event.target.files)} />
              </label>
              {!!files.length && <div className="flex flex-wrap gap-2">{files.map((item, index) => (
                <div key={item.url} className="relative size-20 overflow-hidden rounded-sm bg-page">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img src={item.url} alt={`Ảnh đánh giá ${index + 1}`} className="size-full object-cover" />
                  <button type="button" aria-label="Xoá ảnh" className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white" onClick={() => setFiles((current) => { URL.revokeObjectURL(current[index].url); return current.filter((_, i) => i !== index); })}>
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}</div>}
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="size-4 accent-brand" />
              Ẩn tên khi đánh giá
            </label>
            <div className="flex justify-end gap-3 *:h-10 *:flex-1 md:*:flex-none">
              <Button variant="ghost" className="border border-border" disabled={pending} onClick={() => setOpen(false)}>
                Huỷ
              </Button>
              <Button disabled={pending} onClick={submit}>
                {pending ? 'Đang gửi...' : 'Gửi đánh giá'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
