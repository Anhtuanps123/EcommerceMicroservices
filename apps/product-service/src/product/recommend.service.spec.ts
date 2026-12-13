import { describe, expect, it, vi } from 'vitest';
import { ProductService } from './product.service.js';

describe('Product recommendations', () => {
  it('ranks same-category products, excludes seeds and falls back to best sellers', async () => {
    const findMany = vi.fn()
      .mockResolvedValueOnce([{ categoryId: 'c1' }, { categoryId: null }])
      .mockResolvedValueOnce([{ id: 'p2' }])
      .mockResolvedValueOnce([{ id: 'p3' }]);
    const cache = { wrap: (_key: string, load: () => unknown) => load() };
    const service = new ProductService({ product: { findMany } } as never, cache as never, {} as never);

    await expect(service.recommend(['p1'], 2)).resolves.toEqual([{ id: 'p2' }, { id: 'p3' }]);
    expect(findMany.mock.calls[1][0]).toMatchObject({ where: { categoryId: { in: ['c1'] }, id: { notIn: ['p1'] }, stock: { gt: 0 } }, take: 2 });
    expect(findMany.mock.calls[1][0].orderBy[0]).toEqual({ soldCount: 'desc' });
    expect(findMany.mock.calls[2][0]).toMatchObject({ where: { id: { notIn: ['p1', 'p2'] } }, take: 1 });
  });

  it('without seeds returns best sellers only', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'p9' }]);
    const service = new ProductService({ product: { findMany } } as never, { wrap: (_k: string, load: () => unknown) => load() } as never, {} as never);
    await service.recommend([], 4);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { id: { notIn: [] } }, take: 4 });
  });
});
