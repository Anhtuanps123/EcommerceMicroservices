import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductClient } from '../product/product.client.js';
import { AddCartItemDto, MergeCartDto, SelectCartItemsDto } from './dto/cart.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly products: ProductClient,
  ) {}

  // Giỏ kèm sản phẩm + biến thể hiện tại (product = null nếu sp đã xoá, variant = null nếu biến thể không còn)
  async get(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { cart: { userId } },
      orderBy: { createdAt: 'asc' },
      select: { productId: true, variantId: true, quantity: true, selected: true },
    });
    const products = new Map((await this.products.findMany([...new Set(items.map((item) => item.productId))])).map((product) => [product.id, product]));
    return {
      items: items.map((item) => ({
        ...item,
        variantId: item.variantId || null,
        product: products.get(item.productId) ?? null,
        variant: item.variantId ? (products.get(item.productId)?.variants?.find((v) => v.id === item.variantId) ?? null) : null,
      })),
    };
  }

  async addItem(userId: string, { productId, variantId = '', quantity }: AddCartItemDto) {
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const key = { cartId_productId_variantId: { cartId: cart.id, productId, variantId } };
    const existing = await this.prisma.cartItem.findUnique({ where: key });
    if (!existing && await this.prisma.cartItem.count({ where: { cartId: cart.id } }) >= 100) throw new BadRequestException('Cart can contain at most 100 items');
    await this.checkStock(productId, variantId, quantity + (existing?.quantity ?? 0));

    await this.prisma.cartItem.upsert({
      where: key,
      create: { cartId: cart.id, productId, variantId, quantity },
      update: { quantity: { increment: quantity }, selected: true },
    });
    return this.get(userId);
  }

  // Mua lại (10.13): đơn DELIVERED / CANCELLED của buyer → thêm item còn bán vào giỏ theo tồn kho hiện tại
  async reorder(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.buyerId !== userId) throw new ForbiddenException();
    if (order.status !== 'DELIVERED' && order.status !== 'CANCELLED') throw new BadRequestException('Chỉ mua lại đơn đã giao hoặc đã huỷ');
    return this.addAvailable(userId, order.items);
  }

  // Gộp giỏ khách (10.12) sau đăng nhập: cùng quy tắc mua lại
  merge(userId: string, { items }: MergeCartDto) {
    return this.addAvailable(userId, items);
  }

  // Thêm item còn bán vào giỏ: SL kẹp theo tồn kho trừ phần đã có trong giỏ; không thêm được → skipped kèm lý do
  private async addAvailable(userId: string, items: { productId: string; variantId?: string | null; quantity: number; name?: string }[]) {
    const products = new Map((await this.products.findMany([...new Set(items.map((item) => item.productId))])).map((product) => [product.id, product]));
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: true } });
    const inCart = new Map(cart.items.map((item) => [`${item.productId}:${item.variantId}`, item.quantity]));
    const added: { productId: string; name: string; quantity: number }[] = [];
    const skipped: { productId: string; name: string; reason: string }[] = [];

    for (const item of items) {
      const variantId = item.variantId ?? '';
      const key = `${item.productId}:${variantId}`;
      const product = products.get(item.productId);
      const name = item.name ?? product?.name ?? 'Sản phẩm';
      const variants = product?.variants ?? [];
      const stock = !product ? undefined : variantId ? variants.find((v) => v.id === variantId)?.stock : variants.length ? undefined : product.stock;
      const available = (stock ?? 0) - (inCart.get(key) ?? 0);
      const reason = !product ? 'Sản phẩm đã ngừng bán'
        : stock === undefined ? 'Phân loại không còn bán'
        : available <= 0 ? 'Hết hàng'
        : !inCart.has(key) && inCart.size >= 100 ? 'Giỏ hàng đã đầy'
        : undefined;
      if (reason) {
        skipped.push({ productId: item.productId, name, reason });
        continue;
      }
      const quantity = Math.min(item.quantity, available);
      await this.prisma.cartItem.upsert({
        where: { cartId_productId_variantId: { cartId: cart.id, productId: item.productId, variantId } },
        create: { cartId: cart.id, productId: item.productId, variantId, quantity },
        update: { quantity: { increment: quantity }, selected: true },
      });
      inCart.set(key, (inCart.get(key) ?? 0) + quantity);
      added.push({ productId: item.productId, name, quantity });
    }
    return { added, skipped };
  }

  // Tick / bỏ tick item (items trống → cả giỏ)
  async select(userId: string, { selected, items }: SelectCartItemsDto) {
    await this.prisma.cartItem.updateMany({
      where: {
        cart: { userId },
        ...(items && { OR: items.map(({ productId, variantId = '' }) => ({ productId, variantId })) }),
      },
      data: { selected },
    });
    return this.get(userId);
  }

  async updateItem(userId: string, productId: string, quantity: number, variantId = '') {
    await this.checkStock(productId, variantId, quantity);
    const { count } = await this.prisma.cartItem.updateMany({ where: { productId, variantId, cart: { userId } }, data: { quantity } });
    if (!count) throw new NotFoundException('Item not in cart');
    return this.get(userId);
  }

  async removeItem(userId: string, productId: string, variantId = '') {
    const { count } = await this.prisma.cartItem.deleteMany({ where: { productId, variantId, cart: { userId } } });
    if (!count) throw new NotFoundException('Item not in cart');
  }

  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  }

  // Sp có biến thể bắt buộc chọn biến thể; stock kiểm theo biến thể
  private async checkStock(productId: string, variantId: string, quantity: number) {
    const product = await this.products.findOne(productId);
    if (!product) throw new NotFoundException('Product not found');
    const variants = product.variants ?? [];
    if (!!variants.length !== !!variantId) throw new BadRequestException('Choose a valid product variant');
    const stock = variantId ? variants.find((v) => v.id === variantId)?.stock : product.stock;
    if (stock === undefined) throw new NotFoundException('Variant not found');
    if (quantity > stock) throw new BadRequestException(`Only ${stock} in stock`);
  }
}
