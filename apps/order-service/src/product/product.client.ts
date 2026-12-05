import { HttpException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { callService } from '@ecommerce/shared';

export interface Product {
  id: string;
  name: string;
  price: string;
  stock: number;
  imageUrl: string | null;
  sellerId: string;
  variants: { id: string; option1: string; option2: string | null; sku: string; price: string; stock: number }[];
}

export interface StockItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

// HTTP client gọi Product Service
@Injectable()
export class ProductClient {
  private readonly logger = new Logger(ProductClient.name);
  private readonly baseUrl: string;
  private readonly internalKey: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('PRODUCT_SERVICE_URL');
    this.internalKey = config.getOrThrow<string>('INTERNAL_API_KEY');
  }

  async findOne(id: string): Promise<Product | null> {
    const res = await this.request(`/products/${id}`, {}, 1);
    if (res.status === 404) return null;
    if (!res.ok) throw new ServiceUnavailableException('Product service error');
    return res.json() as Promise<Product>;
  }

  async findMany(ids: string[]): Promise<Product[]> {
    const unique = [...new Set(ids)];
    if (!unique.length) return [];
    const batches = [];
    for (let i = 0; i < unique.length; i += 100) batches.push(unique.slice(i, i + 100));
    const responses = await Promise.all(batches.map((batch) => this.request('/internal/products/lookup', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-key': this.internalKey }, body: JSON.stringify({ ids: batch }),
    }, 1)));
    if (responses.some((response) => !response.ok)) throw new ServiceUnavailableException('Product service error');
    return (await Promise.all(responses.map((response) => response.json() as Promise<Product[]>))).flat();
  }

  // Trừ stock + lấy giá hiện tại; thiếu stock (409) / không có sp (404) → trả nguyên lỗi
  async reserve(items: StockItem[], reservationId?: string): Promise<(Pick<Product, 'id' | 'name' | 'price' | 'sellerId'> & { variantId?: string; variantLabel?: string; sku?: string })[]> {
    const res = await this.stock('reserve', items, undefined, reservationId);
    if (res.status === 400 || res.status === 404 || res.status === 409) {
      const { message } = (await res.json()) as { message: string };
      throw new HttpException(message, res.status);
    }
    if (!res.ok) throw new ServiceUnavailableException('Product service error');
    return res.json() as Promise<Pick<Product, 'id' | 'name' | 'price' | 'sellerId'>[]>;
  }

  // Hoàn stock idempotent: cùng operationId chỉ tăng stock một lần
  async release(items: StockItem[], operationId: string) {
    const res = await this.stock('release', items, operationId);
    if (!res.ok) {
      this.logger.error(`Release stock failed: ${operationId}`);
      throw new ServiceUnavailableException('Could not release stock');
    }
  }

  async confirmReservation(reservationId: string) {
    const res = await this.request('/internal/products/confirm', { method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-key': this.internalKey }, body: JSON.stringify({ reservationId }) }, 1);
    if (!res.ok) throw new ServiceUnavailableException('Could not confirm reservation');
  }

  async releaseReservation(reservationId: string) {
    const res = await this.request('/internal/products/release-reservation', { method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-key': this.internalKey }, body: JSON.stringify({ reservationId }) }, 1);
    if (!res.ok) throw new ServiceUnavailableException('Could not release reservation');
  }

  private stock(action: 'reserve' | 'release', items: StockItem[], operationId?: string, reservationId?: string) {
    return this.request(`/internal/products/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-key': this.internalKey },
      body: JSON.stringify({ items, ...(operationId && { operationId }), ...(reservationId && { reservationId }) }),
    }, action === 'release' ? 1 : 0);
  }

  // retries chỉ cho đọc / thao tác idempotent (confirm, release theo id); reserve không retry
  private request(path: string, init: RequestInit = {}, retries = 0) {
    return callService(`${this.baseUrl}${path}`, { ...init, service: 'product', timeoutMs: 5_000, retries, logger: this.logger }).catch(() => {
      throw new ServiceUnavailableException('Product service unavailable');
    });
  }
}
