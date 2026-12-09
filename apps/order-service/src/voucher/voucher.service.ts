import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { Voucher } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AvailableVouchersQuery, CreateVoucherDto, UpdateVoucherDto } from './dto/voucher.dto.js';

type Tx = Prisma.TransactionClient;

// Lý do không dùng được (null = dùng được); usedByBuyer kiểm tra riêng
export function voucherError(voucher: Voucher, sellerId: string, subtotal: number, now = new Date()) {
  if (voucher.sellerId && voucher.sellerId !== sellerId) return 'Voucher không áp dụng cho shop này';
  if (voucher.startsAt > now) return 'Voucher chưa đến thời gian sử dụng';
  if (voucher.endsAt < now) return 'Voucher đã hết hạn';
  if (voucher.usedCount >= voucher.usageLimit) return 'Voucher đã hết lượt sử dụng';
  if (subtotal < Number(voucher.minOrder)) return `Đơn tối thiểu ${Number(voucher.minOrder).toLocaleString('vi-VN')} ₫`;
  return null;
}

// Số tiền giảm: tiền hàng (AMOUNT/PERCENT) hoặc phí ship (FREESHIP), không vượt phần được giảm
export function voucherDiscount(voucher: Voucher, subtotal: number, shippingFee: number) {
  const value = Number(voucher.value);
  if (voucher.type === 'FREESHIP') return { discount: 0, shippingDiscount: Math.min(value, shippingFee) };
  const raw = voucher.type === 'PERCENT' ? Math.floor((subtotal * value) / 100) : value;
  const capped = voucher.maxDiscount ? Math.min(raw, Number(voucher.maxDiscount)) : raw;
  return { discount: Math.min(capped, subtotal), shippingDiscount: 0 };
}

@Injectable()
export class VoucherService {
  constructor(private readonly prisma: PrismaService) {}

  // SELLER: voucher shop mình; ADMIN: voucher MarketHub (sellerId null)
  private owner = (user: JwtPayload) => (user.role === 'ADMIN' ? null : user.sub);

  listMine(user: JwtPayload) {
    return this.prisma.voucher.findMany({ where: { sellerId: this.owner(user) }, orderBy: { createdAt: 'desc' } });
  }

  async create(dto: CreateVoucherDto, user: JwtPayload) {
    validate(dto);
    return this.prisma.voucher
      .create({ data: { ...dto, sellerId: this.owner(user), startsAt: new Date(dto.startsAt), endsAt: new Date(dto.endsAt) } })
      .catch(handleError);
  }

  async update(id: string, dto: UpdateVoucherDto, user: JwtPayload) {
    const voucher = await this.findOwned(id, user);
    // Đã có người dùng: không đổi mã/loại/giá trị (đơn cũ lưu snapshot theo mã)
    if (voucher.usedCount && (dto.code !== voucher.code || dto.type !== voucher.type || dto.value !== Number(voucher.value)))
      throw new BadRequestException('Voucher đã được sử dụng, chỉ sửa được thời gian, đơn tối thiểu, giảm tối đa, số lượt');
    validate(dto);
    if (dto.usageLimit < voucher.usedCount) throw new BadRequestException(`Số lượt phải ≥ ${voucher.usedCount} (đã dùng)`);
    return this.prisma.voucher
      .update({ where: { id }, data: { ...dto, maxDiscount: dto.maxDiscount ?? null, startsAt: new Date(dto.startsAt), endsAt: new Date(dto.endsAt) } })
      .catch(handleError);
  }

  async remove(id: string, user: JwtPayload) {
    await this.findOwned(id, user);
    const { count } = await this.prisma.voucher.deleteMany({ where: { id, usedCount: 0, usages: { none: {} } } });
    if (!count) throw new BadRequestException('Voucher đã được sử dụng, không thể xoá');
  }

  // Voucher shop + MarketHub đang chạy, kèm lý do không dùng được và số tiền giảm dự kiến
  async available(buyerId: string, { sellerId, subtotal, shippingFee }: AvailableVouchersQuery) {
    const now = new Date();
    const vouchers = await this.prisma.voucher.findMany({
      where: { OR: [{ sellerId }, { sellerId: null }], startsAt: { lte: now }, endsAt: { gte: now } },
      include: { usages: { where: { buyerId }, select: { id: true } } },
      orderBy: [{ sellerId: 'asc' }, { endsAt: 'asc' }],
    });
    return vouchers.map(({ usages, ...voucher }) => {
      const amount = voucherDiscount(voucher, subtotal, shippingFee);
      const error = usages.length ? 'Bạn đã dùng voucher này' : voucherError(voucher, sellerId, subtotal, now);
      return { ...voucher, ...amount, error: error ?? (amount.discount || amount.shippingDiscount ? null : 'Voucher không giảm được cho đơn này') };
    });
  }

  // Áp voucher trong transaction tạo đơn: kiểm điều kiện → trừ lượt nguyên tử → ghi usage (unique voucher+buyer)
  async apply(tx: Tx, code: string, buyerId: string, sellerId: string, subtotal: number) {
    const voucher = await tx.voucher.findUnique({ where: { code } });
    if (!voucher) throw new BadRequestException(`Voucher ${code} không tồn tại`);
    const error = voucherError(voucher, sellerId, subtotal);
    if (error) throw new BadRequestException(`${code}: ${error}`);
    const { count } = await tx.voucher.updateMany({ where: { id: voucher.id, usedCount: { lt: voucher.usageLimit } }, data: { usedCount: { increment: 1 } } });
    if (!count) throw new ConflictException(`${code}: Voucher đã hết lượt sử dụng`);
    return voucher;
  }

  async recordUsage(tx: Tx, voucherId: string, buyerId: string, orderId: string, code: string) {
    await tx.voucherUsage.create({ data: { voucherId, buyerId, orderId } }).catch((e: unknown) => {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException(`${code}: Bạn đã dùng voucher này`);
      throw e;
    });
  }

  // Huỷ đơn → hoàn lượt
  async releaseForOrder(tx: Tx, orderId: string) {
    const usage = await tx.voucherUsage.findUnique({ where: { orderId } });
    if (!usage) return;
    await tx.voucherUsage.delete({ where: { id: usage.id } });
    await tx.voucher.updateMany({ where: { id: usage.voucherId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
  }

  private async findOwned(id: string, user: JwtPayload) {
    const voucher = await this.prisma.voucher.findUnique({ where: { id } });
    if (!voucher) throw new NotFoundException('Voucher not found');
    if (voucher.sellerId !== this.owner(user)) throw new ForbiddenException();
    return voucher;
  }
}

function validate(dto: { type: string; value: number; startsAt: string | Date; endsAt: string | Date }) {
  if (new Date(dto.endsAt) <= new Date(dto.startsAt)) throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
  if (dto.type === 'PERCENT' && dto.value > 100) throw new BadRequestException('Phần trăm giảm tối đa 100');
}

function handleError(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Mã voucher đã tồn tại');
  throw e;
}
