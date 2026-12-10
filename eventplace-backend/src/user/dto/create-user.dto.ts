import { Type } from 'class-transformer';
import { NormalizeEmail } from 'src/utils/normalize-email';
import { NoEdgeSpaces } from 'src/utils/no-edge-spaces';
import {
  IsDate,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  MaxLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MaxLength(25)
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 20)
  username: string;

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsNotEmpty()
  @IsString()
  @Length(6, 50)
  @NoEdgeSpaces()
  password: string;

  @IsOptional()
  @IsString()
  @IsUrl()
  @MaxLength(500)
  avatar?: string;

  @Type(() => Date)
  @IsDate()
  birthDate: Date;

  @IsString()
  @Length(8, 8)
  cep: string;

  @IsString()
  @Length(1, 5)
  number: string;

  @IsString()
  @Length(8, 15)
  cellphone: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  street?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  neighborhood?: string;

  // Complemento do endereço (apartamento, bloco, sala). Opcional.
  @IsOptional()
  @IsString()
  @MaxLength(60)
  complement?: string;
}

export class AddressResponse {
  estado: string;
  localidade: string;
  logradouro: string;
  bairro: string;
  erro?: boolean;
}
