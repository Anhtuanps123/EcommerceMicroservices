export interface CheckoutInput {
  buyerId: string;
  addressId: string;
  authorization?: string;
  idempotencyKey?: string;
  buyNow?: { productId: string; variantId?: string; quantity: number };
  vouchers: { sellerId: string; code: string }[];
  paymentMethod?: 'COD' | 'VNPAY' | 'MOMO';
}

export interface CheckoutItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
}

export interface StockItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface ReservedCheckoutProduct {
  id: string;
  sellerId: string;
  name: string;
  price: string;
  variantId?: string;
  variantLabel?: string;
  sku?: string;
}

export interface CheckoutOrderItem {
  productId: string;
  variantId?: string;
  variantLabel?: string;
  sku?: string;
  name: string;
  price: string;
  quantity: number;
}

export function groupCheckoutItems(items: CheckoutItem[], reserved: ReservedCheckoutProduct[]) {
  if (items.length !== reserved.length) throw new Error('Product reservation response does not match cart');
  const bySeller = new Map<string, CheckoutOrderItem[]>();
  items.forEach(({ productId, quantity }, index) => {
    const product = reserved[index];
    if (product.id !== productId) throw new Error('Product reservation response order mismatch');
    const { sellerId, name, price, variantId, variantLabel, sku } = product;
    bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), { productId, variantId, variantLabel, sku, name, price, quantity }]);
  });
  return bySeller;
}

export interface CheckoutPorts<TOrder, TReserved> {
  address: { get(input: CheckoutInput): Promise<{ recipient: string; phone: string; address: string }> };
  attempts: {
    begin(input: CheckoutInput): Promise<{ id: string; replay: boolean; orderIds: string[] }>;
    expire(id: string): Promise<void>;
  };
  cart: { selected(input: CheckoutInput): Promise<CheckoutItem[]> };
  inventory: {
    reserve(items: StockItem[], attemptId: string): Promise<TReserved[]>;
    release(attemptId: string): Promise<void>;
    confirm(attemptId: string): Promise<void>;
  };
  orders: {
    replay(buyerId: string, ids: string[]): Promise<TOrder[]>;
    commit(input: CheckoutInput, attemptId: string, cartItems: CheckoutItem[], reserved: TReserved[], address: { recipient: string; phone: string; address: string }): Promise<TOrder[]>;
  };
  errors: {
    emptyCart(): Error;
    recovery(operation: 'expire' | 'release' | 'confirm', attemptId: string, error: unknown): void;
  };
}

// Chỉ điều phối use case; HTTP, Prisma, RabbitMQ và transaction nằm ở adapter.
export class CheckoutUseCase<TOrder, TReserved> {
  constructor(private readonly ports: CheckoutPorts<TOrder, TReserved>) {}

  async execute(input: CheckoutInput): Promise<TOrder[]> {
    const address = await this.ports.address.get(input);
    const attempt = await this.ports.attempts.begin(input);
    if (attempt.replay) return this.ports.orders.replay(input.buyerId, attempt.orderIds);

    const cartItems = await this.ports.cart.selected(input).catch(async (error: unknown) => {
      await this.ports.attempts.expire(attempt.id).catch((cause) => this.ports.errors.recovery('expire', attempt.id, cause));
      throw error;
    });
    if (!cartItems.length) {
      await this.ports.attempts.expire(attempt.id);
      throw this.ports.errors.emptyCart();
    }
    const stockItems = cartItems.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId || undefined, quantity }));

    let reserved: TReserved[];
    try {
      reserved = await this.ports.inventory.reserve(stockItems, attempt.id);
    } catch (error) {
      await this.ports.attempts.expire(attempt.id).catch((cause) => this.ports.errors.recovery('expire', attempt.id, cause));
      // Reserve có thể vẫn đang chạy khi HTTP timeout; worker cũng đối soát reservation quá hạn.
      void this.ports.inventory.release(attempt.id).catch((cause) => this.ports.errors.recovery('release', attempt.id, cause));
      throw error;
    }

    let orders: TOrder[];
    try {
      orders = await this.ports.orders.commit(input, attempt.id, cartItems, reserved, address);
    } catch (error) {
      await this.ports.attempts.expire(attempt.id).catch((cause) => this.ports.errors.recovery('expire', attempt.id, cause));
      await this.ports.inventory.release(attempt.id).catch((cause) => this.ports.errors.recovery('release', attempt.id, cause));
      throw error;
    }

    await this.ports.inventory.confirm(attempt.id).catch((cause) => this.ports.errors.recovery('confirm', attempt.id, cause));
    return orders;
  }
}
