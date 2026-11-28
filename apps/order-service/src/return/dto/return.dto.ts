import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import type { ReturnStatus } from '@ecommerce/shared';

const STATUSES: ReturnStatus[] = ['REQUESTED', 'APPROVED', 'REJECTED', 'SHIPPED_BACK', 'RECEIVED', 'REFUNDED'];

export class ReturnItemDto {
  @IsUUID()
  orderItemId: string;

  @IsInt() @Min(1)
  quantity: number;
}

export class CreateReturnDto {
  @IsUUID()
  orderId: string;

  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ReturnItemDto)
  items: ReturnItemDto[];

  @IsString() @MinLength(1) @MaxLength(200)
  reason: string;

  @IsOptional() @IsString() @MaxLength(1000)
  description?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsUrl({ require_tld: false }, { each: true })
  images?: string[];

  @IsString() @MinLength(1) @MaxLength(100)
  bankName: string;

  @IsString() @MinLength(4) @MaxLength(30)
  bankAccount: string;

  @IsString() @MinLength(1) @MaxLength(100)
  accountHolder: string;
}

export class UpdateReturnStatusDto {
  @IsIn(STATUSES)
  status: ReturnStatus;

  // REJECTED bắt buộc
  @IsOptional() @IsString() @MinLength(1) @MaxLength(500)
  rejectReason?: string;

  // SHIPPED_BACK bắt buộc
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100)
  carrier?: string;

  @IsOptional() @IsString() @MinLength(1) @MaxLength(100)
  trackingCode?: string;
}

export class ReturnQuery {
  @IsOptional() @IsIn(STATUSES)
  status?: ReturnStatus;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 10;
}
