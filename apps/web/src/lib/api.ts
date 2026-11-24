// URL public được nhúng vào link/socket chạy trong browser.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

// Khi fetch chạy trong Server Component của container, gọi Gateway qua mạng Compose.
const requestApiUrl = () => (typeof window === 'undefined' ? (process.env.API_INTERNAL_URL ?? API_URL) : API_URL);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const res = await fetch(`${requestApiUrl()}${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
export const query = (params: Record<string, string | number | null | undefined>) => {
  const search = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (value === undefined || value === null || value === '' ? [] : [[key, String(value)]])),
  ).toString();
  return search ? `?${search}` : '';
};
