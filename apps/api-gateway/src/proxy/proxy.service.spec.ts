import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProxyService } from './proxy.service.js';

afterEach(() => vi.unstubAllGlobals());

const request = { headers: { authorization: 'Bearer token' } };
const config = { getOrThrow: (key: string) => key === 'AUTH_SERVICE_URL' ? 'http://auth-service:3001' : 'internal-key' };

describe('Gateway authentication dependency', () => {
  it('returns 503 when Auth is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'buyer', role: 'BUYER', sessionVersion: 1 }) };
    const proxy = new ProxyService(jwt as never, config as never);

    await expect(proxy.forward('http://order-service:3003', request as never, {} as never)).rejects.toMatchObject({ status: 503 });
  });

  it('returns 401 for an invalid JWT without calling Auth', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const jwt = { verifyAsync: vi.fn().mockRejectedValue(new Error('bad token')) };
    const proxy = new ProxyService(jwt as never, config as never);

    await expect(proxy.forward('http://order-service:3003', request as never, {} as never)).rejects.toMatchObject({ status: 401 });
    expect(fetch).not.toHaveBeenCalled();
  });
});
