import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { IsEmail, IsString, Length } from 'class-validator';

// E-mail e senha têm rotas próprias, com confirmação.
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['email', 'password'] as const),
) {}

export class ChangeEmailDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(5, 50)
  password: string;
}

export class UpdatePasswordDto {
  @IsString()
  @Length(5, 50)
  password: string;
  @IsString()
  @Length(5, 50)
  oldPassword: string;
}
