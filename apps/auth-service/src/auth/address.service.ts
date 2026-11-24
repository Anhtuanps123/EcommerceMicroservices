import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddressDto } from './dto/address.dto.js';

const MAX_ADDRESSES = 10;
const omit = { userId: true } as const;

@Injectable()
export class AddressService {
  constructor(private readonly prisma: PrismaService) {}

  // Mặc định trước, mới nhất trước
  list(userId: string) {
    return this.prisma.address.findMany({ where: { userId }, omit, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });
  }

  // Địa chỉ đầu tiên tự thành mặc định
  create(userId: string, dto: AddressDto) {
    return this.prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      if (count >= MAX_ADDRESSES) throw new BadRequestException(`Maximum ${MAX_ADDRESSES} addresses`);
      const isDefault = !!dto.isDefault || count === 0;
      if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.create({ data: { ...dto, userId, isDefault }, omit });
    });
  }

  // Không bỏ được cờ mặc định bằng sửa (phải chọn địa chỉ khác làm mặc định)
  async update(userId: string, id: string, dto: AddressDto) {
    const address = await this.findOwned(userId, id);
    const isDefault = address.isDefault || !!dto.isDefault;
    return this.prisma.$transaction(async (tx) => {
      if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.update({ where: { id }, data: { ...dto, isDefault }, omit });
    });
  }

  async setDefault(userId: string, id: string) {
    await this.findOwned(userId, id);
    return this.prisma.$transaction(async (tx) => {
      await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.update({ where: { id }, data: { isDefault: true }, omit });
    });
  }

  async remove(userId: string, id: string) {
    const address = await this.findOwned(userId, id);
    if (address.isDefault) throw new BadRequestException('Cannot delete default address');
    await this.prisma.address.delete({ where: { id } });
  }

  // Địa chỉ của người khác → 404 (không lộ là có tồn tại)
  private async findOwned(userId: string, id: string) {
    const address = await this.prisma.address.findFirst({ where: { id, userId } });
    if (!address) throw new NotFoundException('Address not found');
    return address;
  }
}
