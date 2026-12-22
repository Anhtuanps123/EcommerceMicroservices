import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class AskAiDto {
  @IsString() @MinLength(1) @MaxLength(1000) text: string;
  @IsUUID() clientId: string;
}
