import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsUUID } from 'class-validator';

export class CreatePaymentDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @IsUUID('all', { each: true })
  orderIds: string[];

  @IsIn(['VNPAY', 'MOMO'])
  method: 'VNPAY' | 'MOMO';
}
