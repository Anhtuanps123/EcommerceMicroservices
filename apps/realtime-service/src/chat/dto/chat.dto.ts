import { Transform, Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class OpenConversationDto {
  @IsUUID() sellerId: string;
  @IsOptional() @IsUUID() productId?: string;
}

export class ConversationQuery {
  @IsOptional() @IsIn(['buyer', 'seller']) as: 'buyer' | 'seller' = 'buyer';
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class MessageQuery {
  @IsOptional() @Type(() => Date) @IsDate() before?: Date;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 30;
}

export class SendMessageDto {
  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)) @IsString() @MaxLength(1000) text?: string;
  @IsOptional() @IsUrl({ require_tld: false, protocols: ['http', 'https'] }) @MaxLength(500) imageUrl?: string;
  @IsOptional() @IsUUID() productId?: string;
  @IsOptional() @IsUUID() clientId?: string;
}
