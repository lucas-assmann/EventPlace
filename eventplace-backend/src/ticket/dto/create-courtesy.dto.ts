import { IsString, IsUUID, Length } from 'class-validator';

// Cortesia: ingresso separado pelo organizador para um convidado.
export class CreateCourtesyDto {
  @IsUUID()
  ticketTypeId: string;

  @IsString()
  @Length(2, 60)
  guestName: string;
}
