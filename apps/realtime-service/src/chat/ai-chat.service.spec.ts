import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiChatService, parseProductQuery } from './ai-chat.service.js';

const question = { id: 'q1', conversationId: 'c1', role: 'user', text: 'bạn biết mình là ai k', clientId: 'k1', createdAt: new Date() };

function setup() {
  const $queryRaw = vi.fn((strings: TemplateStringsArray, ...values: unknown[]) => {
    const sql = strings.join('?');
    if (sql.includes('INSERT INTO "AiConversation"')) return Promise.resolve([{ id: 'c1' }]);
    if (sql.includes('COUNT(*)')) return Promise.resolve([{ count: 0n }]);
    if (sql.includes(`'assistant'`)) return Promise.resolve([{ id: 'a1', role: 'assistant', text: values[2] }]);
    if (sql.includes('INSERT INTO "AiMessage"')) return Promise.resolve([question]);
    if (sql.includes('LIMIT 9')) return Promise.resolve([question]);
    return Promise.resolve([]);
  });
  const env: Record<string, string> = { HERMES_API_URL: 'http://hermes', HERMES_API_KEY: 'key', PRODUCT_SERVICE_URL: 'http://product' };
  return new AiChatService({ $queryRaw } as never, { get: (k: string) => env[k] } as never);
}

const hermesReply = (content: string) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) });

describe('parseProductQuery', () => {
  it('reads productQuery from JSON, fenced JSON or JSON inside prose', () => {
    expect(parseProductQuery('{"productQuery": " tai nghe "}')).toBe('tai nghe');
    expect(parseProductQuery('```json\n{"productQuery": "áo khoác"}\n```')).toBe('áo khoác');
    expect(parseProductQuery('Kết quả: {"productQuery": "giày"} nhé')).toBe('giày');
  });

  it('returns null for prose, null or non-string productQuery', () => {
    expect(parseProductQuery('Mình là trợ lý MarketHub, không biết bạn là ai.')).toBeNull();
    expect(parseProductQuery('{"productQuery": null}')).toBeNull();
    expect(parseProductQuery('{"productQuery": 123}')).toBeNull();
    expect(parseProductQuery('{"productQuery": "   "}')).toBeNull();
    expect(parseProductQuery('null')).toBeNull();
  });
});

describe('AiChatService.ask', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('still answers when classification is prose', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(hermesReply('Mình không biết bạn là ai.'))
      .mockResolvedValueOnce(hermesReply('Mình là Trợ lý MarketHub.'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'bạn biết mình là ai k', clientId: 'k1' } as never);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.answer?.text).toBe('Mình là Trợ lý MarketHub.');
  });

  it('still answers when classification fails with HTTP 500', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockResolvedValueOnce(hermesReply('Xin chào!'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'xin chào', clientId: 'k1' } as never);
    expect(result.answer?.text).toBe('Xin chào!');
  });

  it('searches products when classification returns productQuery', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(hermesReply('{"productQuery": "tai nghe"}'))
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ items: [{ id: 'p1', name: 'Tai nghe', price: '450000', stock: 3 }] }) })
      .mockResolvedValueOnce(hermesReply('Có Tai nghe giá 450.000₫.'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'Gợi ý tai nghe dưới 500k', clientId: 'k1' } as never);
    expect(fetch.mock.calls[1][0]).toBe('http://product/products?search=tai%20nghe&limit=5');
    expect(result.answer?.text).toBe('Có Tai nghe giá 450.000₫.');
  });
});
