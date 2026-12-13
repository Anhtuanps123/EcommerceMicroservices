'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { api, ApiError, errorMessage } from './api';
import type { FormState } from './auth-actions';
import { authed } from './session';
import { uploadImages, validateImages } from './media';

// Thêm (id rỗng) / sửa sản phẩm; kiểm tra trước theo CreateProductDto để báo lỗi từng field tiếng Việt
export async function saveProduct(id: string | undefined, _: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    ['name', 'description', 'price', 'originalPrice', 'stock', 'categoryId'].map((key) => [key, String(formData.get(key) ?? '').trim()]),
  );
  const isPrice = (value: string) => /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
  const isStock = (value: string) => /^\d+$/.test(value);
  const files = formData.getAll('imageFiles').filter((value): value is File => value instanceof File && value.size > 0);
  const manifest = JSON.parse(String(formData.get('imageManifest') || '[]')) as Array<{ type: 'url'; url: string } | { type: 'file'; index: number }>;
  const existingImages = manifest.flatMap((item) => item.type === 'url' ? [item.url] : []);
  values.images = existingImages.join('\n');
  const { groups, variants } = JSON.parse(String(formData.get('variants') || '{"groups":[],"variants":[]}')) as {
    groups: { name: string; options: string[] }[];
    variants: { option1: string; option2?: string; sku: string; price: string; originalPrice?: string; stock: string }[];
  };
  values.variants = String(formData.get('variants') ?? ''); // điền lại editor khi lỗi
  const hasVariants = groups.length > 0;
  const fieldErrors: Record<string, string> = {};
  if (!values.name) fieldErrors.name = 'Nhập tên sản phẩm.';
  else if (values.name.length > 200) fieldErrors.name = 'Tối đa 200 ký tự.';
  if (!hasVariants && !isPrice(values.price)) fieldErrors.price = 'Giá phải lớn hơn 0, tối đa 2 chữ số thập phân.';
  // 10.20: giá gốc tuỳ chọn, phải > giá bán
  const badOriginal = (price: string, original?: string) => !!original?.trim() && (!isPrice(original.trim()) || Number(original) <= Number(price));
  if (!hasVariants && !fieldErrors.price && badOriginal(values.price, values.originalPrice)) fieldErrors.originalPrice = 'Giá gốc phải lớn hơn giá bán, tối đa 2 chữ số thập phân.';
  if (!hasVariants && !isStock(values.stock || '0')) fieldErrors.stock = 'Tồn kho là số nguyên ≥ 0.';
  if (manifest.length > 9) fieldErrors.images = 'Tối đa 9 ảnh.';
  else if (existingImages.some((url) => !/^https?:\/\//.test(url) || !URL.canParse(url))) fieldErrors.images = 'Ảnh hiện tại không hợp lệ.';
  else if (validateImages(files, 9)) fieldErrors.images = validateImages(files, 9)!;
  if (hasVariants) {
    if (groups.some((g) => !g.name || !g.options.length)) fieldErrors.variants = 'Mỗi nhóm cần tên và ít nhất 1 lựa chọn.';
    else if (groups.length === 2 && groups[0].name === groups[1].name) fieldErrors.variants = 'Tên 2 nhóm phân loại phải khác nhau.';
    else if (variants.some((v) => !isPrice(v.price) || !isStock(v.stock) || !v.sku.trim())) fieldErrors.variants = 'Nhập đủ giá (> 0), kho (số nguyên ≥ 0) và SKU cho mọi phân loại.';
    else if (variants.some((v) => badOriginal(v.price, v.originalPrice))) fieldErrors.variants = 'Giá gốc (nếu có) phải lớn hơn giá bán của phân loại.';
    else if (new Set(variants.map((v) => v.sku.trim())).size !== variants.length) fieldErrors.variants = 'SKU không được trùng.';
  }
  if (Object.keys(fieldErrors).length) return { values, fieldErrors };

  const next = id ? `/seller/products/${id}/edit` : '/seller/products/new';
  try {
    await authed(next, async (token) => {
      const uploaded = await uploadImages(token, files);
      const images = manifest.map((item) => item.type === 'url' ? item.url : uploaded[item.index]).filter(Boolean);
      return api(id ? `/products/${id}` : '/products', {
        method: id ? 'PATCH' : 'POST',
        token,
        // Rỗng → null: bỏ mô tả / ảnh / danh mục khi sửa
        // Có phân loại: backend tự tính giá thấp nhất + tổng kho; price/stock gửi kèm chỉ để qua validate
        body: JSON.stringify({
          name: values.name,
          description: values.description || null,
          price: hasVariants ? Number(variants[0].price) : Number(values.price),
          originalPrice: !hasVariants && values.originalPrice ? Number(values.originalPrice) : null,
          stock: hasVariants ? 0 : Number(values.stock || 0),
          images,
          variantGroups: hasVariants ? groups : null,
          variants: variants.map((v) => ({ option1: v.option1, option2: v.option2, sku: v.sku.trim(), price: Number(v.price), originalPrice: v.originalPrice?.trim() ? Number(v.originalPrice) : null, stock: Number(v.stock) })),
          categoryId: values.categoryId || null,
        }),
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    const messages: Record<number, string> = {
      403: 'Bạn không có quyền sửa sản phẩm này.',
      404: 'Sản phẩm không còn tồn tại.',
    };
    if (error instanceof ApiError && error.status === 400 && /category/i.test(error.message))
      return { values, fieldErrors: { categoryId: 'Danh mục không còn tồn tại.' } };
    if (error instanceof ApiError && error.status === 409 && /SKU/i.test(error.message))
      return { values, fieldErrors: { variants: 'SKU đã dùng cho sản phẩm khác trong shop.' } };
    return { values, error: (error instanceof ApiError && messages[error.status]) || errorMessage(error) };
  }
  redirect('/seller/products');
}

// DELETE /products/:id → 204 (đơn cũ vẫn giữ snapshot)
export async function deleteProduct(id: string) {
  try {
    await authed('/seller/products', (token) => api(`/products/${id}`, { method: 'DELETE', token }));
  } catch (error) {
    unstable_rethrow(error);
    return { error: errorMessage(error) };
  }
  refresh();
  return { error: undefined };
}
