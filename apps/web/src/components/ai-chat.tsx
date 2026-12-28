'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, SendHorizontal } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';

type AiProduct = Pick<Product, 'id' | 'name' | 'price' | 'imageUrl'>;
type Message = { id: string; role: string; text: string; createdAt: string; products?: AiProduct[] };

function MessageText({ text }: { text: string }) {
  return text.split(/(\/products\/[0-9a-f-]{36})/gi).map((part, index) =>
    /^\/products\/[0-9a-f-]{36}$/i.test(part)
      ? <Link key={index} href={part} className="underline">Xem sản phẩm</Link>
      : <span key={index}>{part}</span>,
  );
}

function ProductCards({ products }: { products: AiProduct[] }) {
  return (
    <ul aria-label="Sản phẩm gợi ý" className="grid w-full gap-2 sm:grid-cols-2">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link href={`/products/${product.id}`} className="flex gap-3 rounded-md border border-border bg-surface p-2.5 hover:border-brand">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt="" loading="lazy" className="size-14 shrink-0 rounded-sm object-cover" />
            ) : (
              <span className="size-14 shrink-0 rounded-sm bg-page" />
            )}
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-caption">{product.name}</span>
              <span className="block text-caption font-semibold text-brand">{formatPrice(product.price)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AiChat({ token, initialMessages }: { token: string; initialMessages: Message[] }) {
  const [items, setItems] = useState(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [items, sending]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = text.trim();
    if (!question || sending) return;
    const clientId = crypto.randomUUID();
    setText('');
    setError('');
    setSending(true);
    setItems((current) => [...current, { id: clientId, role: 'user', text: question, createdAt: new Date().toISOString() }]);
    try {
      const result = await api<{ question: Message; answer: Message | null }>('/chat/ai/messages', {
        method: 'POST', token, body: JSON.stringify({ text: question, clientId }),
      });
      let answer = result.answer;
      for (let attempt = 0; !answer && attempt < 45; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const page = await api<{ items: (Message & { clientId?: string })[] }>('/chat/ai/messages', { token });
        answer = page.items.find((item) => item.clientId === `reply:${clientId}`) ?? null;
      }
      if (!answer) throw new Error('Trợ lý trả lời quá lâu. Vui lòng tải lại trang.');
      setItems((current) => [...current.filter((item) => item.id !== clientId), result.question, answer]);
    } catch (cause) {
      setItems((current) => current.filter((item) => item.id !== clientId));
      setText(question);
      setError(errorMessage(cause));
    } finally { setSending(false); }
  }

  return (
    <main className="mx-auto flex h-[calc(100dvh-170px)] min-h-120 max-w-3xl flex-col overflow-hidden rounded-md bg-surface shadow-card">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Bot className="size-7 text-brand" aria-hidden="true" />
        <div className="flex-1"><h1 className="font-semibold">Trợ lý Market</h1><p className="text-caption text-fg-secondary">Tư vấn sản phẩm và cách dùng MarketHub</p></div>
        <Link href="/chat" className="text-caption text-brand hover:underline">Chat với shop</Link>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {items.length === 0 && <p className="py-12 text-center text-fg-secondary">Bạn cần tìm sản phẩm gì? Hãy hỏi Trợ lý Market.</p>}
        {items.map((item) => (
          <div key={item.id} className={`flex flex-col gap-2 ${item.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 ${item.role === 'user' ? 'bg-brand text-on-brand' : 'bg-page text-fg'}`}>
              <MessageText text={item.text} />
            </div>
            {!!item.products?.length && <ProductCards products={item.products} />}
          </div>
        ))}
        {sending && <p className="text-caption text-fg-secondary">Trợ lý đang trả lời...</p>}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="border-t border-border p-4">
        {error && <p role="alert" className="mb-2 text-caption text-error">{error}</p>}
        <div className="flex gap-2">
          <input value={text} onChange={(event) => setText(event.target.value)} maxLength={1000} disabled={sending} placeholder="Nhập câu hỏi của bạn..." aria-label="Câu hỏi cho Trợ lý Market" className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 outline-none focus:border-brand" />
          <button type="submit" disabled={sending || !text.trim()} aria-label="Gửi câu hỏi" className="rounded-md bg-brand px-4 text-on-brand disabled:opacity-50"><SendHorizontal className="size-5" /></button>
        </div>
      </form>
    </main>
  );
}
