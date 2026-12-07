import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Appropriate_age } from '../../../generated/prisma/enums';

export class CreateEventDto {
  @IsString()
  @Length(3, 50)
  @IsNotEmpty()
  title: string;

  @IsString()
  @Length(3, 255)
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  banner?: string;

  @Transform(({ value }) => new Date(value as string))
  @IsDate()
  @IsNotEmpty()
  date: Date;

  @IsEnum(Appropriate_age)
  @IsNotEmpty()
  appropriate_age: Appropriate_age;

  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  max_person_quantity: number;

  @IsString()
  @IsNotEmpty()
  @Length(8, 8)
  cep: string;

  @IsString()
  number: string;

  // Complemento do endereço (apartamento, bloco, sala). Opcional.
  @IsOptional()
  @IsString()
  @MaxLength(60)
  complement?: string;

  @Transform(({ value }) => new Date(value as string))
  @IsNotEmpty()
  endAt: Date;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTicketTypeDto)
  ticketType: CreateTicketTypeDto[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  artistIds?: string[];

  @IsString()
  @Length(8, 15)
  cellphone: string;
}

export class Event_localizationDto {
  estado: string;
  localidade: string;
  logradouro: string;
  bairro: string;
  erro?: boolean;
}

export class CreateTicketTypeDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  price: number;

  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  quantity: number;
}
