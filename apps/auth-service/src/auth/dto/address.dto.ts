import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class AddressDto {
  @IsString() @MinLength(2) @MaxLength(100)
  recipient: string;

  @Matches(/^(?:\+84|0)[0-9]{9,10}$/)
  phone: string;

  @IsString() @MinLength(2) @MaxLength(100)
  province: string;

  @IsString() @MinLength(2) @MaxLength(100)
  district: string;

  @IsString() @MinLength(2) @MaxLength(100)
  ward: string;

  @IsString() @MinLength(2) @MaxLength(255)
  street: string;

  @IsOptional() @IsBoolean()
  isDefault?: boolean;
}
