import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { extractTokenFromHeader } from 'src/utils/auth.utils';
import { Public } from 'src/utils/public.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import {
  ChangeEmailDto,
  UpdatePasswordDto,
  UpdateUserDto,
} from './dto/update-user.dto';
import { UserService } from './user.service';

interface AuthRequest extends Request {
  user: JwtPayload;
}

interface JwtPayload {
  id: string;
}

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Public()
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get('search')
  search(@Query('query') query: string) {
    return this.userService.search(query);
  }

  @Get()
  findOne(@Req() request: AuthRequest) {
    const id = request.user.id;
    return this.userService.findOne(id);
  }

  @Public()
  @Get('verify')
  verifyEmail(@Query('code') code: string) {
    return this.userService.verifyEmail(code);
  }

  @Patch()
  update(@Req() request: AuthRequest, @Body() updateUserDto: UpdateUserDto) {
    const id = request.user.id;
    return this.userService.update(id, updateUserDto);
  }

  @Put('password')
  updatePassword(
    @Req() request: AuthRequest,
    @Body() updatePasswordDto: UpdatePasswordDto,
  ) {
    const id = request.user.id;
    return this.userService.updatePassword(
      id,
      updatePasswordDto.password,
      updatePasswordDto.oldPassword,
    );
  }

  @Put('email')
  changeEmail(@Req() request: AuthRequest, @Body() dto: ChangeEmailDto) {
    return this.userService.requestEmailChange(
      request.user.id,
      dto.email,
      dto.password,
    );
  }

  @Public()
  @Get('verify-status')
  findByEmail(@Query('email') email: string) {
    return this.userService.findByEmail(email);
  }

  @Delete()
  remove(@Req() request: AuthRequest) {
    const user = request.user;
    const token = extractTokenFromHeader(request);

    return this.userService.remove(user.id, token!);
  }
}
