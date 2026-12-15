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

describe('Reorder (10.13)', () => {
  const order = (patch = {}) => ({
    id: 'order', buyerId: 'buyer', status: 'DELIVERED',
    items: [
      { productId: 'gone', variantId: null, name: 'Đã xoá', quantity: 1 },
      { productId: 'p1', variantId: null, name: 'Áo', quantity: 5 },
      { productId: 'p2', variantId: 'v-old', name: 'Quần', quantity: 1 },
      { productId: 'p3', variantId: null, name: 'Mũ', quantity: 2 },
    ],
    ...patch,
  });
  const setup = (o: unknown) => {
    const prisma = {
      order: { findUnique: vi.fn().mockResolvedValue(o) },
      cart: { upsert: vi.fn().mockResolvedValue({ id: 'cart', items: [{ productId: 'p3', variantId: '', quantity: 4 }] }) },
      cartItem: { upsert: vi.fn() },
    };
    const products = { findMany: vi.fn().mockResolvedValue([
      { id: 'p1', name: 'Áo', stock: 3, variants: [] },
      { id: 'p2', name: 'Quần', stock: 0, variants: [{ id: 'v-new', stock: 5 }] },
      { id: 'p3', name: 'Mũ', stock: 4, variants: [] },
    ]) };
    return { prisma, cart: new CartService(prisma as never, products as never) };
  };

  it('adds available items with clamped quantity and reports skipped ones', async () => {
    const { prisma, cart } = setup(order());
    const result = await cart.reorder('buyer', 'order');
    expect(result.added).toEqual([{ productId: 'p1', name: 'Áo', quantity: 3 }]);
    expect(result.skipped.map((s) => s.reason)).toEqual(['Sản phẩm đã ngừng bán', 'Phân loại không còn bán', 'Hết hàng']);
    expect(prisma.cartItem.upsert).toHaveBeenCalledTimes(1);
  });

  it('rejects other buyers and orders not delivered/cancelled', async () => {
    await expect(setup(order()).cart.reorder('other', 'order')).rejects.toThrow('Forbidden');
    await expect(setup(order({ status: 'SHIPPING' })).cart.reorder('buyer', 'order')).rejects.toThrow('Chỉ mua lại');
    await expect(setup(null).cart.reorder('buyer', 'order')).rejects.toThrow('Order not found');
  });

  it('merges guest cart with product names and no variant chosen → skipped (10.12)', async () => {
    const { prisma, cart } = setup(null);
    const result = await cart.merge('buyer', { items: [
      { productId: 'p1', quantity: 2 },
      { productId: 'p2', quantity: 1 },
      { productId: 'p2', variantId: 'v-new', quantity: 9 },
      { productId: 'gone', quantity: 1 },
    ] });
    expect(result.added).toEqual([{ productId: 'p1', name: 'Áo', quantity: 2 }, { productId: 'p2', name: 'Quần', quantity: 5 }]);
    expect(result.skipped).toEqual([
      { productId: 'p2', name: 'Quần', reason: 'Phân loại không còn bán' },
      { productId: 'gone', name: 'Sản phẩm', reason: 'Sản phẩm đã ngừng bán' },
    ]);
    expect(prisma.cartItem.upsert).toHaveBeenCalledTimes(2);
  });
});
