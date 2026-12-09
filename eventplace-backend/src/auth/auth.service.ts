import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { Cron, CronExpression } from '@nestjs/schedule';
import { verify } from '@node-rs/argon2';
import {
  NeededValidationException,
  UserNotFoundException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { CreateAuthDto } from './dto/create-auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}
  async validateUser(
    createAuthDto: CreateAuthDto,
  ): Promise<{ acess_token: string }> {
    // Sem diferenciar maiúsculas: contas antigas podem ter o e-mail gravado
    // com letras maiúsculas.
    const user = await this.prisma.user.findFirst({
      where: { email: { equals: createAuthDto.email, mode: 'insensitive' } },
      omit: { password: false },
    });

    // A senha é conferida antes de qualquer outro erro, e e-mail ou senha
    // errados têm a mesma resposta: assim o login não revela se a conta existe.
    const passwordMatch = user
      ? await verify(user.password, createAuthDto.password)
      : false;

    if (!user || !passwordMatch) {
      throw new UserNotFoundException();
    }

    if (user.isVerified === false) {
      await this.emailService.sendEmail(user.email, user.id);
      throw new NeededValidationException();
    }

    const session = await this.prisma.sessionList.create({
      data: {
        userId: user.id,
        // O jwtid deixa cada token único, mesmo em dois logins no mesmo segundo.
        token: await this.jwtService.signAsync(
          { id: user.id },
          { jwtid: randomUUID() },
        ),
      },
    });

    return { acess_token: session.token };
  }

  async logout(token: string) {
    await this.prisma.sessionList.deleteMany({
      where: { token },
    });
    return 'Deslogado com sucesso!';
  }

  @Cron(CronExpression.EVERY_HOUR)
  async expiredTokenSessionList() {
    const sessions = await this.prisma.sessionList.findMany();

    for (const session of sessions) {
      // eslint-disable-next-line
      const decoded = this.jwtService.decode(session.token) as { exp: number };
      const isExpired = decoded.exp < Math.floor(Date.now() / 1000);

      if (isExpired) {
        await this.prisma.sessionList.deleteMany({
          where: { token: session.token },
        });
      }
    }
  }
}
