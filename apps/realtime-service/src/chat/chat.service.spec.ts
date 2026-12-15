import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatService } from './chat.service.js';

const conversation = { id: 'c1', buyerId: 'buyer', sellerId: 'seller' };

function setup() {
  const prisma = {
    conversation: { findUnique: vi.fn().mockResolvedValue(conversation), update: vi.fn(), upsert: vi.fn(), aggregate: vi.fn() },
    message: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
    $transaction: vi.fn((ops: unknown[]) => Promise.all(ops)),
  };
  const events = { publish: vi.fn() };
  const config = { getOrThrow: () => 'http://auth:3001' };
  return { prisma, events, service: new ChatService(prisma as never, config as never, events as never) };
}

const stubUsers = (users: object[]) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => users }));

describe('ChatService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects chatting with yourself or a non-seller', async () => {
    const { service } = setup();
    await expect(service.open('seller', { sellerId: 'seller' })).rejects.toBeInstanceOf(BadRequestException);
    stubUsers([{ id: 'buyer', fullName: 'An', role: 'BUYER' }, { id: 'b2', fullName: 'Bình', role: 'BUYER' }]);
    await expect(service.open('buyer', { sellerId: 'b2' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('opens a conversation with name snapshots', async () => {
    const { service, prisma } = setup();
    stubUsers([{ id: 'buyer', fullName: 'An', role: 'BUYER' }, { id: 'seller', fullName: 'Shop', role: 'SELLER' }]);
    await service.open('buyer', { sellerId: 'seller', productId: 'p1' });
    expect(prisma.conversation.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ buyerName: 'An', sellerName: 'Shop', productId: 'p1' }),
    }));
  });

  it('stores a buyer message, bumps seller unread and publishes', async () => {
    const { service, prisma, events } = setup();
    prisma.message.create.mockReturnValue({ id: 'm1' });
    prisma.conversation.update.mockReturnValue(conversation);
    await service.send('buyer', 'c1', { text: 'Còn hàng không?' });
    expect(prisma.conversation.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ lastMessage: 'Còn hàng không?', sellerUnread: { increment: 1 } }),
    }));
    expect(events.publish).toHaveBeenCalledWith('chat.message', expect.objectContaining({ buyerId: 'buyer', sellerId: 'seller' }));
  });

  it('returns the existing message when a clientId is retried', async () => {
    const { service, prisma, events } = setup();
    prisma.message.findUnique.mockResolvedValue({ id: 'm1' });
    await expect(service.send('buyer', 'c1', { text: 'hi', clientId: 'x' })).resolves.toEqual({ id: 'm1' });
    expect(prisma.message.create).not.toHaveBeenCalled();
    expect(events.publish).not.toHaveBeenCalled();
  });

  it('rejects empty messages and outsiders', async () => {
    const { service } = setup();
    await expect(service.send('buyer', 'c1', {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.send('stranger', 'c1', { text: 'hi' })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('sums unread counts per role', async () => {
    const { service, prisma } = setup();
    prisma.conversation.aggregate
      .mockReturnValueOnce({ _sum: { buyerUnread: 2 } })
      .mockReturnValueOnce({ _sum: { sellerUnread: null } });
    await expect(service.unread('u')).resolves.toEqual({ buyer: 2, seller: 0, total: 2 });
  });
});
