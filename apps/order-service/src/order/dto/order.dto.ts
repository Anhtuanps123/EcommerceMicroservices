import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { AddCartItemDto } from '../../cart/dto/cart.dto.js';
import { OrderStatus, PaymentMethod } from '../../generated/prisma/enums.js';

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  // Bắt buộc khi chuyển SHIPPING
  @IsOptional() @IsString() @MaxLength(100)
  carrier?: string;

  @IsOptional() @IsString() @MaxLength(100)
  trackingCode?: string;

  @IsOptional() @IsDateString()
  estimatedDelivery?: string;
}

export class CreateOrderDto {
  @IsUUID()
  addressId: string;

  // Mua ngay: đặt thẳng 1 sp, không đụng giỏ; bỏ trống → đặt các item đã tick trong giỏ
  @IsOptional() @ValidateNested() @Type(() => AddCartItemDto)
  buyNow?: AddCartItemDto;

  // Tối đa 1 voucher / đơn (seller): voucher shop đó hoặc MarketHub
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => OrderVoucherDto)
  vouchers?: OrderVoucherDto[];

  // COD (mặc định) / VNPAY / MOMO: online → tạo đơn rồi gọi POST /payments để lấy payUrl
  @IsOptional() @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;
}

export class OrderVoucherDto {
  @IsUUID()
  sellerId: string;

  @Matches(/^[A-Z0-9_-]{4,20}$/)
  code: string;
}

export class ListOrdersQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
