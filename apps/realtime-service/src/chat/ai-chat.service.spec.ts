import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiChatService, parseProductIntent, searchAttempts, stripPriceWords } from './ai-chat.service.js';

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

const items = (list: { id: string; name: string; price: string }[]) => ({ ok: true, status: 200, json: async () => ({ items: list.map((p) => ({ ...p, stock: 3 })) }) });

describe('parseProductIntent', () => {
  it('reads productQuery and price range from JSON, fenced JSON or JSON inside prose', () => {
    expect(parseProductIntent('{"productQuery": " tai nghe ", "minPrice": null, "maxPrice": 1000000}')).toEqual({ productQuery: 'tai nghe', minPrice: null, maxPrice: 1000000 });
    expect(parseProductIntent('```json\n{"productQuery": "áo khoác", "minPrice": 200000}\n```')).toEqual({ productQuery: 'áo khoác', minPrice: 200000, maxPrice: null });
    expect(parseProductIntent('Kết quả: {"productQuery": "giày"} nhé')).toEqual({ productQuery: 'giày', minPrice: null, maxPrice: null });
  });

  it('ignores invalid prices and swaps a reversed range', () => {
    expect(parseProductIntent('{"productQuery": "tai nghe", "minPrice": "500k", "maxPrice": -1}')).toEqual({ productQuery: 'tai nghe', minPrice: null, maxPrice: null });
    expect(parseProductIntent('{"productQuery": "tai nghe", "minPrice": 1200000, "maxPrice": 800000}')).toEqual({ productQuery: 'tai nghe', minPrice: 800000, maxPrice: 1200000 });
  });

  it('returns null for prose, null or non-string productQuery', () => {
    expect(parseProductIntent('Mình là trợ lý MarketHub, không biết bạn là ai.')).toBeNull();
    expect(parseProductIntent('{"productQuery": null, "maxPrice": 500000}')).toBeNull();
    expect(parseProductIntent('{"productQuery": 123}')).toBeNull();
    expect(parseProductIntent('{"productQuery": "   "}')).toBeNull();
    expect(parseProductIntent('null')).toBeNull();
  });
});

describe('stripPriceWords / searchAttempts', () => {
  it('removes numbers and price words', () => {
    expect(stripPriceWords('tai nghe dưới 500k')).toBe('tai nghe');
    expect(stripPriceWords('Tai nghe khoảng 1tr')).toBe('Tai nghe');
    expect(stripPriceWords('tai nghe 1 triệu')).toBe('tai nghe');
    expect(stripPriceWords('áo khoác tầm 300 nghìn')).toBe('áo khoác');
  });

  it('tries the original query, then without price words, then without the price filter', () => {
    expect(searchAttempts({ productQuery: 'tai nghe dưới 500k', minPrice: null, maxPrice: 500000 })).toEqual([
      { search: 'tai nghe dưới 500k', minPrice: null, maxPrice: 500000 },
      { search: 'tai nghe', minPrice: null, maxPrice: 500000 },
      { search: 'tai nghe dưới 500k', minPrice: null, maxPrice: null },
      { search: 'tai nghe', minPrice: null, maxPrice: null },
    ]);
    expect(searchAttempts({ productQuery: 'tai nghe', minPrice: null, maxPrice: null })).toEqual([{ search: 'tai nghe', minPrice: null, maxPrice: null }]);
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
    expect((result as { answer?: { text?: string } }).answer?.text).toBe('Mình là Trợ lý MarketHub.');
  });

  it('still answers when classification fails with HTTP 500', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockResolvedValueOnce(hermesReply('Xin chào!'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'xin chào', clientId: 'k1' } as never);
    expect((result as { answer?: { text?: string } }).answer?.text).toBe('Xin chào!');
  });

  it('searches products with the price range from classification', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(hermesReply('{"productQuery": "tai nghe", "minPrice": null, "maxPrice": 500000}'))
      .mockResolvedValueOnce(items([{ id: 'p1', name: 'Tai nghe', price: '450000' }]))
      .mockResolvedValueOnce(hermesReply('Có Tai nghe giá 450.000₫.'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'Gợi ý tai nghe dưới 500k', clientId: 'k1' } as never);
    expect(fetch.mock.calls[1][0]).toBe('http://product/products?search=tai+nghe&limit=5&maxPrice=500000');
    expect((result as { answer?: { text?: string } }).answer?.text).toBe('Có Tai nghe giá 450.000₫.');
  });

  it('retries without price words, then without the price filter, and tells the real price range', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(hermesReply('{"productQuery": "tai nghe 1 triệu", "minPrice": 800000, "maxPrice": 1200000}'))
      .mockResolvedValueOnce(items([]))
      .mockResolvedValueOnce(items([]))
      .mockResolvedValueOnce(items([]))
      .mockResolvedValueOnce(items([{ id: 'p1', name: 'Tai nghe A', price: '58300' }, { id: 'p2', name: 'Tai nghe B', price: '445500' }]))
      .mockResolvedValueOnce(hermesReply('Shop chỉ có tai nghe từ 58.300₫ đến 445.500₫.'));
    vi.stubGlobal('fetch', fetch);
    const result = await setup().ask('u1', { text: 'tai nghe khoảng 1tr', clientId: 'k1' } as never);
    expect(fetch.mock.calls.slice(1, 5).map((c) => c[0])).toEqual([
      'http://product/products?search=tai+nghe+1+tri%E1%BB%87u&limit=5&minPrice=800000&maxPrice=1200000',
      'http://product/products?search=tai+nghe&limit=5&minPrice=800000&maxPrice=1200000',
      'http://product/products?search=tai+nghe+1+tri%E1%BB%87u&limit=5',
      'http://product/products?search=tai+nghe&limit=5',
    ]);
    const system = JSON.parse(fetch.mock.calls[5][1].body).messages[0].content as string;
    expect(system).toContain('giá thực tế từ 58300₫ đến 445500₫');
    expect(system).not.toContain('chưa tìm thấy sản phẩm phù hợp');
    expect((result as { answer?: { text?: string } }).answer?.text).toBe('Shop chỉ có tai nghe từ 58.300₫ đến 445.500₫.');
  });

  it('says nothing was found when every attempt is empty', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(hermesReply('{"productQuery": "máy bay"}'))
      .mockResolvedValueOnce(items([]))
      .mockResolvedValueOnce(hermesReply('Chưa tìm thấy.'));
    vi.stubGlobal('fetch', fetch);
    await setup().ask('u1', { text: 'bán máy bay không', clientId: 'k1' } as never);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetch.mock.calls[2][1].body).messages[0].content).toContain('chưa tìm thấy sản phẩm phù hợp');
  });
});

describe('AiChatService products', () => {
  const stored = (role: string, text: string, productIds: string[] | null) => ({ id: text, conversationId: 'c1', role, text, clientId: null, createdAt: new Date(), productIds });
  const withRows = (rows: unknown[]) => new AiChatService(
    { $queryRaw: vi.fn((strings: TemplateStringsArray) => Promise.resolve(strings.join('?').includes('"AiConversation"') ? [{ id: 'c1' }] : [...rows].reverse())) } as never,
    { get: () => 'http://product' } as never,
  );

  it('saves at most 5 product ids and returns the products with the new answer', async () => {
    const list = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `p${n}`, name: `Tai nghe ${n}`, price: '450000' }));
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(hermesReply('{"productQuery": "tai nghe"}'))
      .mockResolvedValueOnce(items(list))
      .mockResolvedValueOnce(hermesReply('Có tai nghe.')));
    const service = setup();
    const { answer } = await service.ask('u1', { text: 'tai nghe', clientId: 'k1' } as never) as { answer: { text: string; products: unknown[] } };
    expect(answer.text).toBe('Có tai nghe.');
    expect(answer.products).toEqual(list.slice(0, 5).map((p) => ({ ...p, imageUrl: null })));
    const { calls } = (service as unknown as { prisma: { $queryRaw: { mock: { calls: unknown[][] } } } }).prisma.$queryRaw.mock;
    expect(calls.flat()).toContainEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
  });

  it('loads current products for history in one call, skipping deleted ones', async () => {
    const fetch = vi.fn().mockResolvedValue(items([{ id: 'p2', name: 'B', price: '2' }, { id: 'p1', name: 'A', price: '1' }]));
    vi.stubGlobal('fetch', fetch);
    const page = await withRows([stored('user', 'hỏi', []), stored('assistant', 'gợi ý', ['p1', 'p3', 'p2']), stored('assistant', 'lại', ['p1']), stored('assistant', 'tin cũ', null)]).messages('u1');
    expect(fetch.mock.calls.map((c) => c[0])).toEqual(['http://product/products?ids=p1%2Cp3%2Cp2&limit=100']);
    expect(page.items.map((m) => m.products.map((p) => p.name))).toEqual([[], ['A', 'B'], ['A'], []]);
    expect(page.items[1]).not.toHaveProperty('productIds');
  });

  it('returns messages with empty products when Product Service fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    expect((await withRows([stored('assistant', 'gợi ý', ['p1'])]).messages('u1')).items).toMatchObject([{ text: 'gợi ý', products: [] }]);
  });

  it('does not call Product Service when no message has products', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await withRows([stored('assistant', 'tin cũ', null)]).messages('u1');
    expect(fetch).not.toHaveBeenCalled();
  });
});
