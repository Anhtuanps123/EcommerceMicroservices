import { describe, expect, it, vi } from 'vitest';
import { RecommendationService } from './recommendation.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('RecommendationService', () => {
  it('returns co-purchased product ids, excluding cancelled orders and seeds', async () => {
    const $queryRaw = vi.fn().mockResolvedValue([{ productId: 'p2' }, { productId: 'p3' }]);
    const service = new RecommendationService({ $queryRaw } as unknown as PrismaService);
    await expect(service.boughtTogether(['p1'], 6)).resolves.toEqual(['p2', 'p3']);
    const [strings, ...values] = $queryRaw.mock.calls[0];
    expect(strings.join('?')).toContain(`status <> 'CANCELLED'`);
    expect(values).toEqual([['p1'], ['p1'], 6]);
  });
});
