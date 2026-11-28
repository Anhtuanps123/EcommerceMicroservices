import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsUUID, Matches, Max, Min } from 'class-validator';
import { VoucherType } from '../../generated/prisma/enums.js';

export class CreateVoucherDto {
  // Mã in hoa/số/gạch, 4–20 ký tự
  @Matches(/^[A-Z0-9_-]{4,20}$/)
  code: string;

  @IsEnum(VoucherType)
  type: VoucherType;

  // AMOUNT/FREESHIP: số tiền; PERCENT: 1–100
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive()
  value: number;

  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive()
  maxDiscount?: number | null;

  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  minOrder?: number;

  @IsDateString()
  startsAt: string;

  @IsDateString()
  endsAt: string;

  @IsInt() @Min(1) @Max(1_000_000)
  usageLimit: number;
}

// Sửa = gửi lại đủ trường như tạo
export class UpdateVoucherDto extends CreateVoucherDto {}

// Buyer xem voucher dùng được cho 1 đơn (seller) với tạm tính / phí ship hiện tại
export class AvailableVouchersQuery {
  @IsUUID()
  sellerId: string;

  @Type(() => Number) @IsNumber() @Min(0)
  subtotal: number;

  @Type(() => Number) @IsNumber() @Min(0)
  shippingFee: number;
}
