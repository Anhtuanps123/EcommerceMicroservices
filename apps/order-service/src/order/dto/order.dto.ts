import { Type } from 'class-transformer';
import {
  IsDateString,
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Carrier, OrderStatus, PaymentMethod } from '../../generated/prisma/enums.js';

export class ShippingInfoDto {
  @IsEnum(Carrier)
  carrier: Carrier;

  @Matches(/^[A-Za-z0-9-]{4,40}$/, { message: 'trackingCode must be 4-40 letters, digits or dashes' })
  trackingCode: string;

  @IsOptional()
  @IsDateString()
  estimatedDelivery?: string;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  // Bắt buộc khi chuyển SHIPPING
  @ValidateIf((dto: UpdateOrderStatusDto) => dto.status === 'SHIPPING')
  @IsDefined()
  @ValidateNested()
  @Type(() => ShippingInfoDto)
  shipping?: ShippingInfoDto;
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

// Địa chỉ giao (client gửi từ sổ địa chỉ bên Auth), Order lưu snapshot
export class ShippingAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @Matches(/^(0|\+84)\d{9}$/, { message: 'phone must be a valid Vietnamese phone number' })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  province: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  ward: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  street: string;
}

export class CreateOrderDto {
  // Web tạo khi mở Checkout; gửi lại cùng id → trả đơn đã tạo
  @IsUUID()
  checkoutId: string;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsDefined()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;
}
