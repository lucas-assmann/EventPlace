import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CheckinTicketDto {
  @IsString()
  @IsNotEmpty()
  entryCode: string;

  @IsUUID()
  eventId: string;
}
