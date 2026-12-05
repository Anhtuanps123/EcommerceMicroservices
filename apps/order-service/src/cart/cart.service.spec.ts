import { describe, expect, it, vi } from 'vitest';
import { CartService } from './cart.service.js';

describe('Cart product lookup', () => {
  it('loads distinct products in one bounded request', async () => {
    const items = [
      { productId: 'product-a', variantId: '', quantity: 1, selected: true },
      { productId: 'product-a', variantId: 'variant-a', quantity: 1, selected: true },
      { productId: 'product-b', variantId: '', quantity: 1, selected: true },
    ];
    const products = { findMany: vi.fn().mockResolvedValue([{ id: 'product-a', variants: [] }, { id: 'product-b', variants: [] }]) };
    const prisma = { cartItem: { findMany: vi.fn().mockResolvedValue(items) } };
    const cart = new CartService(prisma as never, products as never);

    const result = await cart.get('buyer');
    expect(products.findMany).toHaveBeenCalledWith(['product-a', 'product-b']);
    expect(products.findMany).toHaveBeenCalledTimes(1);
    expect(result.items.map((item) => item.product?.id)).toEqual(['product-a', 'product-a', 'product-b']);
  });
});
