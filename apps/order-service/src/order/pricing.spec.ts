import { describe, expect, it } from 'vitest';
import { priceOrder } from './pricing.js';

const str = (o: ReturnType<typeof priceOrder>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.toString()]));

describe('priceOrder', () => {
  it('dưới 500.000₫ → phí ship 30.000₫', () => {
    expect(str(priceOrder([{ price: '150000', quantity: 2 }, { price: '99000.50', quantity: 1 }]))).toEqual({
      subtotal: '399000.5',
      shippingFee: '30000',
      discountTotal: '0',
      total: '429000.5',
      freeShippingRemaining: '100999.5',
    });
  });

  it('đúng 500.000₫ → miễn phí', () => {
    expect(str(priceOrder([{ price: '250000', quantity: 2 }]))).toMatchObject({ shippingFee: '0', total: '500000', freeShippingRemaining: '0' });
  });

  it('trên 500.000₫ → miễn phí', () => {
    expect(str(priceOrder([{ price: '1290000', quantity: 1 }]))).toMatchObject({ shippingFee: '0', total: '1290000' });
  });

  it('499.999,99₫ → vẫn tính phí', () => {
    expect(str(priceOrder([{ price: '499999.99', quantity: 1 }]))).toMatchObject({ shippingFee: '30000', freeShippingRemaining: '0.01' });
  });
});
