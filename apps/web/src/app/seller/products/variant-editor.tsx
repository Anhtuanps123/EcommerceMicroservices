'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Button, cx } from '@/components/ui';

type Row = { sku: string; price: string; originalPrice: string; stock: string };
const cell = 'h-9 w-full rounded-sm border border-border bg-surface px-2 outline-none focus:border-brand';

// Figma seller 71:8873: tối đa 2 nhóm × 10 lựa chọn, bảng giá/kho/SKU theo tổ hợp → hidden input `variants` (JSON)
// submitted: JSON vừa gửi (submit lỗi → điền lại), không có → lấy từ product
export function VariantEditor({ product, submitted, error }: { product?: Product; submitted?: string; error?: string }) {
  const initial = submitted
    ? (JSON.parse(submitted) as { groups: { name: string; options: string[] }[]; variants: (Row & { option1: string; option2?: string | null })[] })
    : {
        groups: product?.variantGroups ?? [],
        variants: (product?.variants ?? []).map((v) => ({ ...v, price: String(Number(v.price)), originalPrice: v.originalPrice ? String(Number(v.originalPrice)) : '', stock: String(v.stock) })),
      };
  const [groups, setGroups] = useState(initial.groups.map((g) => ({ name: g.name, options: g.options.join(', ') })));
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(initial.variants.map((v) => [`${v.option1}\0${v.option2 ?? ''}`, { sku: v.sku, price: v.price, originalPrice: v.originalPrice ?? '', stock: v.stock }])),
  );

  const parsed = groups.map((g) => ({ name: g.name.trim(), options: [...new Set(g.options.split(',').map((o) => o.trim()).filter(Boolean))].slice(0, 10) }));
  const combos = parsed.length
    ? parsed[0].options.flatMap((one) => (parsed[1] ? parsed[1].options : [undefined]).map((two) => ({ one, two, key: `${one}\0${two ?? ''}` })))
    : [];
  const variants = combos.map(({ one, two, key }) => ({ option1: one, option2: two, ...(rows[key] ?? { sku: '', price: '', originalPrice: '', stock: '0' }) }));
  const setRow = (key: string, field: keyof Row, value: string) =>
    setRows((r) => ({ ...r, [key]: { ...(r[key] ?? { sku: '', price: '', originalPrice: '', stock: '0' }), [field]: value } }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="variants" value={JSON.stringify({ groups: parsed, variants })} />
      <div className="flex items-center justify-between">
        <span className="font-medium">Phân loại hàng</span>
        {groups.length < 2 && (
          <Button type="button" variant="secondary" className="h-9 gap-1 px-3" onClick={() => setGroups([...groups, { name: '', options: '' }])}>
            <Plus className="size-4" /> Thêm nhóm phân loại
          </Button>
        )}
      </div>
      {!groups.length && <p className="text-caption text-fg-muted">Không có phân loại: dùng Giá và Tồn kho ở trên.</p>}
      {groups.map((group, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-sm bg-page p-3 md:flex-row md:items-center">
          <input
            className={cx(cell, 'md:w-40')}
            placeholder={i ? 'VD: Kích thước' : 'VD: Màu sắc'}
            maxLength={50}
            value={group.name}
            onChange={(e) => setGroups(groups.map((g, j) => (j === i ? { ...g, name: e.target.value } : g)))}
          />
          <input
            className={cx(cell, 'md:flex-1')}
            placeholder="Các lựa chọn, cách nhau dấu phẩy (tối đa 10)"
            value={group.options}
            onChange={(e) => setGroups(groups.map((g, j) => (j === i ? { ...g, options: e.target.value } : g)))}
          />
          <button type="button" aria-label="Xoá nhóm" className="self-end text-fg-muted hover:text-error md:self-auto" onClick={() => setGroups(groups.filter((_, j) => j !== i))}>
            <X className="size-5" />
          </button>
        </div>
      ))}
      {combos.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-150 text-left">
            <thead className="text-caption text-fg-secondary">
              <tr>
                <th className="py-2 pr-2 font-medium">Phân loại</th>
                <th className="p-2 font-medium">Giá (₫) *</th>
                <th className="p-2 font-medium">Giá gốc (₫)</th>
                <th className="p-2 font-medium">Kho *</th>
                <th className="p-2 font-medium">SKU *</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v, i) => {
                const key = combos[i].key;
                return (
                  <tr key={key} className="border-t border-border">
                    <td className="py-2 pr-2">{[v.option1, v.option2].filter(Boolean).join(' · ')}</td>
                    <td className="p-2"><input className={cell} inputMode="decimal" value={v.price} onChange={(e) => setRow(key, 'price', e.target.value)} /></td>
                    <td className="p-2"><input className={cell} inputMode="decimal" placeholder="Không giảm" value={v.originalPrice} onChange={(e) => setRow(key, 'originalPrice', e.target.value)} /></td>
                    <td className="p-2"><input className={cell} inputMode="numeric" value={v.stock} onChange={(e) => setRow(key, 'stock', e.target.value)} /></td>
                    <td className="p-2"><input className={cell} maxLength={100} value={v.sku} onChange={(e) => setRow(key, 'sku', e.target.value)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {error && <span className="text-caption text-error">{error}</span>}
    </div>
  );
}
