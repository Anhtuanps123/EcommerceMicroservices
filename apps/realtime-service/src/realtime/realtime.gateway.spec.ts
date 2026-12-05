import { afterEach, describe, expect, it, vi } from 'vitest';
import { RealtimeGateway } from './realtime.gateway.js';

describe('Realtime session revalidation', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('disconnects a socket when Auth reports a newer session version', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ sessionVersion: 2, role: 'BUYER' }) }));
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'buyer-1', sessionVersion: 1, role: 'BUYER' }) };
    const config = { getOrThrow: (key: string) => key === 'AUTH_SERVICE_URL' ? 'http://auth:3001' : 'test-key' };
    const socket = { connected: true, data: { token: 'old-token' }, disconnect: vi.fn() };
    const gateway = new RealtimeGateway(jwt as never, config as never);

    await (gateway as unknown as { revalidate(socket: unknown): Promise<void> }).revalidate(socket);

    expect(socket.disconnect).toHaveBeenCalledWith(true);
  });
});
