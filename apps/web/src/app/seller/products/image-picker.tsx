'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Star, Trash2, Upload } from 'lucide-react';
import { Button, cx } from '@/components/ui';

type Item = { id: string; url: string; file?: File };

export function ImagePicker({ initialUrls, error }: { initialUrls: string[]; error?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>(() => initialUrls.map((url) => ({ id: url, url })));
  const [localError, setLocalError] = useState<string>();

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const transfer = new DataTransfer();
    items.forEach((item) => item.file && transfer.items.add(item.file));
    input.files = transfer.files;
  }, [items]);

  const add = (files: FileList | null) => {
    const selected = Array.from(files ?? []);
    if (items.length + selected.length > 9) return setLocalError('Tối đa 9 ảnh.');
    const invalid = selected.find((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024);
    if (invalid) return setLocalError('Chỉ nhận JPG/PNG/WebP, tối đa 5MB mỗi ảnh.');
    setLocalError(undefined);
    setItems((current) => [...current, ...selected.map((file) => ({ id: crypto.randomUUID(), url: URL.createObjectURL(file), file }))]);
  };

  const move = (from: number, to: number) => setItems((current) => {
    if (to < 0 || to >= current.length) return current;
    const next = [...current];
    next.splice(to, 0, next.splice(from, 1)[0]);
    return next;
  });
  const remove = (index: number) => setItems((current) => {
    const item = current[index];
    if (item.file) URL.revokeObjectURL(item.url);
    return current.filter((_, i) => i !== index);
  });
  let fileIndex = 0;
  const manifest = items.map((item) => item.file ? { type: 'file', index: fileIndex++ } : { type: 'url', url: item.url });

  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium">Ảnh sản phẩm (tối đa 9 ảnh, JPG/PNG/WebP ≤ 5MB)</span>
      <input type="hidden" name="imageManifest" value={JSON.stringify(manifest)} />
      <input ref={inputRef} name="imageFiles" type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => add(event.target.files)} />
      <Button type="button" variant="secondary" className="w-fit" onClick={() => inputRef.current?.click()} disabled={items.length >= 9}>
        <Upload className="size-4" /> Tải ảnh lên
      </Button>
      {(error || localError) && <span className="text-caption text-error">{error || localError}</span>}
      <div className="flex flex-wrap gap-3">
        {items.length ? items.map((item, index) => (
          <div key={item.id} className={cx('relative size-28 overflow-hidden rounded-sm border bg-page', index === 0 ? 'border-brand ring-1 ring-brand' : 'border-border')}>
            {/* eslint-disable-next-line @next/next/no-img-element -- preview local blob hoặc media URL */}
            <img src={item.url} alt={`Ảnh ${index + 1}`} className="size-full object-cover" />
            {index === 0 && <span className="absolute left-1 top-1 flex items-center gap-1 rounded bg-brand px-1.5 py-0.5 text-[10px] text-white"><Star className="size-3 fill-current" /> Bìa</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/55 p-1 text-white">
              <button type="button" aria-label="Đưa sang trái" disabled={index === 0} onClick={() => move(index, index - 1)}><ChevronLeft className="size-4" /></button>
              <button type="button" aria-label="Đặt làm ảnh bìa" onClick={() => move(index, 0)}><Star className="size-4" /></button>
              <button type="button" aria-label="Đưa sang phải" disabled={index === items.length - 1} onClick={() => move(index, index + 1)}><ChevronRight className="size-4" /></button>
              <button type="button" aria-label="Xoá ảnh" onClick={() => remove(index)}><Trash2 className="size-4" /></button>
            </div>
          </div>
        )) : (
          <div className="flex size-28 items-center justify-center rounded-sm bg-page text-fg-muted"><ImageIcon className="size-8" /></div>
        )}
      </div>
      <span className="text-caption text-fg-muted">Ảnh đầu tiên là ảnh bìa. Dùng các nút trên ảnh để đổi thứ tự.</span>
    </div>
  );
}
