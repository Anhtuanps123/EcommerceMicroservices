import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { pricing, ProductService } from './product.service.js';

describe('pricing (10.20)', () => {
  it('computes discount percent from originalPrice', () => {
    expect(pricing({ price: 75, originalPrice: 100 })).toEqual({ price: 75, originalPrice: 100, discountPercent: 25 });
    expect(pricing({ price: 999, originalPrice: 1000 }).discountPercent).toBe(1);
    expect(pricing({ price: 50, originalPrice: null })).toEqual({ price: 50, originalPrice: null, discountPercent: 0 });
  });

  it('rejects originalPrice <= price', () => {
    expect(() => pricing({ price: 100, originalPrice: 100 })).toThrow(BadRequestException);
  });

  it('uses the cheapest variant prices and keeps current originalPrice on partial update', async () => {
    const prisma = { product: { create: vi.fn().mockResolvedValue({}) } };
    const service = new ProductService(prisma as never, { invalidate: vi.fn() } as never, {} as never);
    await service.create({ name: 'A', price: 1, variantGroups: [{ name: 'Size', options: ['S', 'M'] }], variants: [
      { option1: 'S', sku: 'S', price: 80, originalPrice: 100, stock: 1 },
      { option1: 'M', sku: 'M', price: 90, stock: 1 },
    ] }, { sub: 'seller-1' } as never);
    expect(prisma.product.create.mock.calls[0][0].data).toMatchObject({ price: 80, originalPrice: 100, discountPercent: 20 });

    const tx = { product: { findUniqueOrThrow: vi.fn().mockResolvedValue({ price: 100, originalPrice: 200, variants: [] }), update: vi.fn() } };
    const prisma2 = { product: { findUnique: vi.fn().mockResolvedValue({ sellerId: 'seller-1' }) }, $transaction: (cb: (t: typeof tx) => unknown) => cb(tx) };
    const service2 = new ProductService(prisma2 as never, { invalidate: vi.fn() } as never, {} as never);
    await service2.update('p', { price: 150 }, { sub: 'seller-1', role: 'SELLER' } as never);
    expect(tx.product.update.mock.calls[0][0].data).toMatchObject({ price: 150, originalPrice: 200, discountPercent: 25 });
    await expect(service2.update('p', { price: 250 }, { sub: 'seller-1', role: 'SELLER' } as never)).rejects.toThrow(BadRequestException);
  });
});
