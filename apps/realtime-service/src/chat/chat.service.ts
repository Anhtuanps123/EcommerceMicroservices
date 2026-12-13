import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CHAT_MESSAGE, CHAT_READ, callService } from '@ecommerce/shared';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChatEventsService } from './chat-events.service.js';
import { ConversationQuery, MessageQuery, OpenConversationDto, SendMessageDto } from './dto/chat.dto.js';

type User = { id: string; fullName: string | null; role: string };

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly events: ChatEventsService,
  ) {}

  // Mở hội thoại với shop (tạo nếu chưa có), cập nhật tên + sản phẩm đang hỏi
  async open(userId: string, dto: OpenConversationDto) {
    if (dto.sellerId === userId) throw new BadRequestException('Cannot chat with yourself');
    const users = await this.users([userId, dto.sellerId]);
    const seller = users.get(dto.sellerId);
    if (seller?.role !== 'SELLER') throw new NotFoundException('Seller not found');
    const names = { buyerName: users.get(userId)?.fullName ?? null, sellerName: seller.fullName };
    return this.prisma.conversation.upsert({
      where: { buyerId_sellerId: { buyerId: userId, sellerId: dto.sellerId } },
      create: { buyerId: userId, sellerId: dto.sellerId, productId: dto.productId, ...names },
      update: { ...names, ...(dto.productId && { productId: dto.productId }) },
    });
  }

  // Danh sách theo vai: buyer (hội thoại mình mở) / seller (hội thoại khách đã nhắn); tìm theo tên bên kia hoặc tin cuối
  async list(userId: string, { as, search, page, limit }: ConversationQuery) {
    const contains = search?.trim() ? { contains: search.trim(), mode: 'insensitive' as const } : undefined;
    const where: Prisma.ConversationWhereInput = as === 'seller'
      ? { sellerId: userId, lastSenderId: { not: null }, ...(contains && { OR: [{ buyerName: contains }, { lastMessage: contains }] }) }
      : { buyerId: userId, ...(contains && { OR: [{ sellerName: contains }, { lastMessage: contains }] }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.conversation.findMany({ where, orderBy: { lastMessageAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.conversation.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  async findOne(userId: string, id: string) {
    const conversation = await this.prisma.conversation.findUnique({ where: { id } });
    if (!conversation) throw new NotFoundException('Conversation not found');
    if (conversation.buyerId !== userId && conversation.sellerId !== userId) throw new ForbiddenException();
    return conversation;
  }

  // Tin nhắn mới nhất trước khi phân trang, trả về theo thứ tự cũ → mới
  async messages(userId: string, id: string, { before, limit }: MessageQuery) {
    await this.findOne(userId, id);
    const items = await this.prisma.message.findMany({
      where: { conversationId: id, ...(before && { createdAt: { lt: before } }) },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });
    return { items: items.slice(0, limit).reverse(), hasMore: items.length > limit };
  }

  // Lưu tin + cập nhật hội thoại (tăng chưa đọc bên kia) trong 1 transaction → publish; cùng clientId → trả tin cũ
  async send(userId: string, id: string, dto: SendMessageDto) {
    if (!dto.text && !dto.imageUrl && !dto.productId) throw new BadRequestException('Message is empty');
    const conversation = await this.findOne(userId, id);
    if (dto.clientId) {
      const existing = await this.prisma.message.findUnique({ where: { senderId_clientId: { senderId: userId, clientId: dto.clientId } } });
      if (existing) return existing;
    }
    const isBuyer = conversation.buyerId === userId;
    const createdAt = new Date();
    try {
      const [message, updated] = await this.prisma.$transaction([
        this.prisma.message.create({
          data: { conversationId: id, senderId: userId, text: dto.text || null, imageUrl: dto.imageUrl, productId: dto.productId, clientId: dto.clientId, createdAt },
        }),
        this.prisma.conversation.update({
          where: { id },
          data: {
            lastMessage: dto.text || (dto.imageUrl ? '[Hình ảnh]' : '[Sản phẩm]'),
            lastSenderId: userId,
            lastMessageAt: createdAt,
            ...(dto.productId && { productId: dto.productId }),
            ...(isBuyer ? { sellerUnread: { increment: 1 } } : { buyerUnread: { increment: 1 } }),
          },
        }),
      ]);
      this.events.publish(CHAT_MESSAGE, { conversationId: id, buyerId: updated.buyerId, sellerId: updated.sellerId, message, conversation: updated });
      return message;
    } catch (error) {
      if (dto.clientId && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return this.prisma.message.findUniqueOrThrow({ where: { senderId_clientId: { senderId: userId, clientId: dto.clientId } } });
      }
      throw error;
    }
  }

  // Đánh dấu đã đọc phía mình → bên kia thấy "Đã xem", tab khác cập nhật số chưa đọc
  async read(userId: string, id: string) {
    const conversation = await this.findOne(userId, id);
    const readAt = new Date();
    const updated = await this.prisma.conversation.update({
      where: { id },
      data: conversation.buyerId === userId ? { buyerUnread: 0, buyerReadAt: readAt } : { sellerUnread: 0, sellerReadAt: readAt },
    });
    this.events.publish(CHAT_READ, { conversationId: id, buyerId: updated.buyerId, sellerId: updated.sellerId, readerId: userId, readAt });
    return updated;
  }

  async unread(userId: string) {
    const [buyer, seller] = await this.prisma.$transaction([
      this.prisma.conversation.aggregate({ where: { buyerId: userId }, _sum: { buyerUnread: true } }),
      this.prisma.conversation.aggregate({ where: { sellerId: userId }, _sum: { sellerUnread: true } }),
    ]);
    const counts = { buyer: buyer._sum.buyerUnread ?? 0, seller: seller._sum.sellerUnread ?? 0 };
    return { ...counts, total: counts.buyer + counts.seller };
  }

  private async users(ids: string[]) {
    const response = await callService(`${this.config.getOrThrow('AUTH_SERVICE_URL')}/auth/users?ids=${ids.join(',')}`, {
      service: 'auth', timeoutMs: 3_000, retries: 1, logger: this.logger,
    }).catch(() => null);
    if (!response?.ok) throw new ServiceUnavailableException('Auth service unavailable');
    const users = (await response.json()) as User[];
    return new Map(users.map((user) => [user.id, user]));
  }
}
