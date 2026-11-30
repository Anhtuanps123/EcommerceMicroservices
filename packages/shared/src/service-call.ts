// Gọi service khác: deadline mỗi lần gọi, retry khi lỗi kết nối / 5xx (không retry khi timeout), log lỗi / chậm
export interface ServiceCallOptions extends RequestInit {
  service: string;
  timeoutMs: number;
  retries?: number; // chỉ đặt > 0 cho thao tác đọc hoặc ghi idempotent
  logger?: { warn(message: string): void };
}

const SLOW_MS = 1_000;

export async function callService(url: string, { service, timeoutMs, retries = 0, logger = console, ...init }: ServiceCallOptions): Promise<Response> {
  const path = new URL(url).pathname;
  for (let attempt = 0; ; attempt++) {
    const start = Date.now();
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      const ms = Date.now() - start;
      if (response.status >= 500 || ms > SLOW_MS) logger.warn(`dependency=${service} ${init.method ?? 'GET'} ${path} ${response.status} ${ms}ms attempt=${attempt + 1}`);
      if (response.status < 500 || attempt >= retries) return response;
    } catch (error) {
      const timedOut = (error as Error).name === 'TimeoutError';
      logger.warn(`dependency=${service} ${init.method ?? 'GET'} ${path} ${timedOut ? 'timeout' : 'error'} ${Date.now() - start}ms attempt=${attempt + 1}`);
      if (timedOut || attempt >= retries) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
