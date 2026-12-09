import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateNested } from 'class-validator';

class StockItemDto {
  @IsUUID()
  productId!: string;

  @IsOptional() @IsUUID()
  variantId?: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class StockDto {
  @IsOptional() @IsUUID()
  reservationId?: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => StockItemDto)
  items!: StockItemDto[];
}

export class ReservationDto {
  @IsUUID()
  reservationId!: string;
}

export class LookupProductsDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids!: string[];
}

export class ReleaseStockDto extends StockDto {
  @IsString()
  @MaxLength(100)
  operationId!: string;
}
