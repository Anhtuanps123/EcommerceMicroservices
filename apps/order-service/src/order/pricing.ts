import { FREE_SHIPPING_MIN, SHIPPING_FEE } from '@ecommerce/shared';
import { Prisma } from '../generated/prisma/client.js';

const { Decimal } = Prisma;

// Tiền 1 đơn (1 seller): phí ship cố định, miễn phí khi tạm tính ≥ FREE_SHIPPING_MIN
export function priceOrder(items: { price: string | Prisma.Decimal; quantity: number }[]) {
  const subtotal = items.reduce((sum, i) => sum.add(new Decimal(i.price).mul(i.quantity)), new Decimal(0));
  const free = subtotal.gte(FREE_SHIPPING_MIN);
  const shippingFee = new Decimal(free ? 0 : SHIPPING_FEE);
  const discountTotal = new Decimal(0);
  return {
    subtotal,
    shippingFee,
    discountTotal,
    total: subtotal.add(shippingFee).sub(discountTotal),
    freeShippingRemaining: free ? new Decimal(0) : new Decimal(FREE_SHIPPING_MIN).sub(subtotal),
  };
}
