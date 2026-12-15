import { api, query } from '@/lib/api';
import { getProduct, idParam, textParam } from '@/lib/catalog';
import { authed, getCurrentUser, requireSeller } from '@/lib/session';
import type { ChatMessage, Conversation, Paged } from '@/lib/types';
import { ChatApp } from './chat-app';

// Server: tải danh sách + hội thoại đang mở (?c) + tin mới nhất + sản phẩm đang hỏi → ChatApp (client)
export async function ChatInbox({ role, basePath, searchParams }: { role: 'buyer' | 'seller'; basePath: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const search = textParam(params.q);
  const id = idParam(params.c);
  const next = `${basePath}${query({ c: id, q: search })}`;
  const [user, data] = await Promise.all([
    role === 'seller' ? requireSeller(next) : getCurrentUser(),
    authed(next, async (token) => {
      const [list, active, messages] = await Promise.all([
        api<Paged<Conversation>>(`/chat/conversations${query({ as: role, search, limit: 50 })}`, { token }),
        id ? api<Conversation>(`/chat/conversations/${id}`, { token }).catch(() => null) : null,
        id ? api<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${id}/messages`, { token }).catch(() => null) : null,
      ]);
      return { token, list: list.items, active, messages };
    }),
  ]);
  const product = data.active?.productId ? await getProduct(data.active.productId) : null;
  return (
    <ChatApp
      key={data.active?.id ?? 'none'}
      token={data.token}
      userId={user!.id}
      role={role}
      basePath={basePath}
      search={search}
      conversations={data.list}
      active={data.active && data.messages ? data.active : null}
      messages={data.messages}
      product={product}
    />
  );
}
