import { describe, expect, it, vi } from 'vitest';
import { CheckoutUseCase, groupCheckoutItems, type CheckoutPorts } from './checkout.use-case.js';

const input = { buyerId: 'buyer', addressId: 'address', authorization: 'Bearer token', vouchers: [] };
const address = { recipient: 'A', phone: '1', address: 'Street' };
const item = { id: 'cart-item', productId: 'product', variantId: '', quantity: 2 };
const reserved = { id: 'product', name: 'Item', price: '100', sellerId: 'seller' };
const order = { id: 'order' };

function setup(replay = false) {
  const ports: CheckoutPorts<typeof order, typeof reserved> = {
    address: { get: vi.fn().mockResolvedValue(address) },
    attempts: { begin: vi.fn().mockResolvedValue({ id: 'attempt', replay, orderIds: ['order'] }), expire: vi.fn().mockResolvedValue(undefined) },
    cart: { selected: vi.fn().mockResolvedValue([item]) },
    inventory: { reserve: vi.fn().mockResolvedValue([reserved]), release: vi.fn().mockResolvedValue(undefined), confirm: vi.fn().mockResolvedValue(undefined) },
    orders: { replay: vi.fn().mockResolvedValue([order]), commit: vi.fn().mockResolvedValue([order]) },
    errors: { emptyCart: () => new Error('empty cart'), recovery: vi.fn() },
  };
  return { ports, useCase: new CheckoutUseCase(ports) };
}

describe('CheckoutUseCase with in-memory ports', () => {
  it('groups reservation snapshots by seller and rejects a mismatched response', () => {
    const grouped = groupCheckoutItems([item, { ...item, id: 'cart-2', productId: 'other' }], [reserved, { id: 'other', name: 'Other', price: '200', sellerId: 'seller-2' }]);
    expect([...grouped.keys()]).toEqual(['seller', 'seller-2']);
    expect(grouped.get('seller')?.[0]).toMatchObject({ productId: 'product', quantity: 2, price: '100' });
    expect(() => groupCheckoutItems([item], [{ ...reserved, id: 'wrong' }])).toThrow(/order mismatch/);
  });

  it('reserves, commits and confirms in order', async () => {
    const { ports, useCase } = setup();
    const calls: string[] = [];
    vi.mocked(ports.inventory.reserve).mockImplementation(async () => { calls.push('reserve'); return [reserved]; });
    vi.mocked(ports.orders.commit).mockImplementation(async () => { calls.push('commit'); return [order]; });
    vi.mocked(ports.inventory.confirm).mockImplementation(async () => { calls.push('confirm'); });

    await expect(useCase.execute(input)).resolves.toEqual([order]);
    expect(calls).toEqual(['reserve', 'commit', 'confirm']);
    expect(ports.inventory.reserve).toHaveBeenCalledWith([{ productId: 'product', variantId: undefined, quantity: 2 }], 'attempt');
  });

  it('replays an existing checkout without touching inventory', async () => {
    const { ports, useCase } = setup(true);
    await expect(useCase.execute(input)).resolves.toEqual([order]);
    expect(ports.orders.replay).toHaveBeenCalledWith('buyer', ['order']);
    expect(ports.cart.selected).not.toHaveBeenCalled();
    expect(ports.inventory.reserve).not.toHaveBeenCalled();
  });

  it('expires and releases when reserve fails', async () => {
    const { ports, useCase } = setup();
    vi.mocked(ports.inventory.reserve).mockRejectedValue(new Error('out of stock'));
    await expect(useCase.execute(input)).rejects.toThrow('out of stock');
    expect(ports.attempts.expire).toHaveBeenCalledWith('attempt');
    expect(ports.inventory.release).toHaveBeenCalledWith('attempt');
    expect(ports.orders.commit).not.toHaveBeenCalled();
  });

  it('compensates after commit fails; confirm is never called', async () => {
    const { ports, useCase } = setup();
    vi.mocked(ports.orders.commit).mockRejectedValue(new Error('order DB failed'));
    await expect(useCase.execute(input)).rejects.toThrow('order DB failed');
    expect(ports.attempts.expire).toHaveBeenCalledWith('attempt');
    expect(ports.inventory.release).toHaveBeenCalledWith('attempt');
    expect(ports.inventory.confirm).not.toHaveBeenCalled();
  });

  it('keeps the committed result if confirmation fails; worker can reconcile', async () => {
    const { ports, useCase } = setup();
    vi.mocked(ports.inventory.confirm).mockRejectedValue(new Error('Product offline'));
    await expect(useCase.execute(input)).resolves.toEqual([order]);
    expect(ports.errors.recovery).toHaveBeenCalledWith('confirm', 'attempt', expect.any(Error));
  });
});
