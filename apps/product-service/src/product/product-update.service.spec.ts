import { describe, expect, it, vi } from 'vitest';
import { ProductService } from './product.service.js';

describe('Product variant update', () => {
  it('keeps variant IDs when SKUs are swapped between the same option combinations', async () => {
    const current = { id: 'product-1', sellerId: 'seller-1', price: 10, stock: 2, variants: [
      { id: 'variant-red', option1: 'Red', option2: null, sku: 'RED' },
      { id: 'variant-blue', option1: 'Blue', option2: null, sku: 'BLUE' },
    ] };
    const operations: string[] = [];
    const tx = {
      product: { findUniqueOrThrow: vi.fn().mockResolvedValue(current), update: vi.fn().mockResolvedValue(current) },
      productVariant: {
        findFirst: vi.fn().mockResolvedValue(null),
        deleteMany: vi.fn().mockImplementation(async () => { operations.push('delete'); }),
        update: vi.fn().mockImplementation(async ({ where, data }) => { operations.push(`${where.id}:${data.sku}`); }),
        create: vi.fn(),
      },
    };
    const prisma = { product: { findUnique: vi.fn().mockResolvedValue({ sellerId: 'seller-1' }) }, $transaction: (callback: (client: typeof tx) => Promise<unknown>) => callback(tx) };
    const cache = { invalidate: vi.fn() };
    const service = new ProductService(prisma as never, cache as never, {} as never);
    await service.update('product-1', { variantGroups: [{ name: 'Color', options: ['Red', 'Blue'] }], variants: [
      { option1: 'Red', sku: 'BLUE', price: 10, stock: 1 },
      { option1: 'Blue', sku: 'RED', price: 10, stock: 1 },
    ] }, { sub: 'seller-1', role: 'SELLER' } as never);

    expect(tx.productVariant.create).not.toHaveBeenCalled();
    expect(operations.slice(1, 3)).toEqual([expect.stringMatching(/^variant-red:__tmp_/), expect.stringMatching(/^variant-blue:__tmp_/)]);
    expect(operations.slice(3)).toEqual(['variant-red:BLUE', 'variant-blue:RED']);
  });
});
