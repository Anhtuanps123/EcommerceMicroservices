// Gọi backend qua API Gateway; API_URL cho trình duyệt (socket, link Google)
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
// Server (SSR / Server Action) trong Docker gọi Gateway qua mạng nội bộ (API_INTERNAL_URL=http://api-gateway:3000)
const BASE_URL = (typeof window === 'undefined' && process.env.API_INTERNAL_URL) || API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Server (SSR / Server Action): chuyển IP khách cho Gateway để rate limit theo từng người, không theo IP container web
async function clientIp() {
  if (typeof window !== 'undefined') return null;
  try {
    const { headers } = await import('next/headers');
    return (await headers()).get('x-forwarded-for');
  } catch {
    return null; // ngoài request (build / prerender)
  }
}

export async function api<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const isFormData = rest.body instanceof FormData;
  const ip = await clientIp();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(rest.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(ip ? { 'X-Forwarded-For': ip } : {}),
      ...headers,
    },
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // NestJS trả message dạng string hoặc mảng (lỗi validation)
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new ApiError(res.status, message ?? res.statusText);
  }
  return body as T;
}

// Lỗi API → câu báo tiếng Việt chung (lỗi riêng từng màn xử lý trước khi gọi hàm này)
export const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.status === 429
      ? 'Bạn thao tác quá nhanh, thử lại sau ít phút.'
      : error.message
    : 'Không kết nối được máy chủ, thử lại sau.';

// { page: 2, search: '' } → "?page=2" (bỏ giá trị rỗng)
export const query = (params: Record<string, string | number | boolean | null | undefined>) => {
  const search = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (value === undefined || value === null || value === '' ? [] : [[key, String(value)]])),
  ).toString();
  return search ? `?${search}` : '';
};
