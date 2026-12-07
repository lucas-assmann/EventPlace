import { BadRequestException, Injectable } from '@nestjs/common';
import { verify } from '@node-rs/argon2';
import { EmailService } from 'src/utils/email';
import { GetCep } from 'src/utils/get.cep.utils';
import { UserAge } from 'src/utils/user.age';
import {
  DateInvalidException,
  EmailOrCodeInvalidException,
  InvalidPasswordException,
  InvalidUserCepException,
  UserAlreadyExistsException,
} from '../errors/user.error';
import { PrismaService } from '../prisma.service';
import { hashPassword } from '../utils/hash.password';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private getCep: GetCep,
    private email: EmailService,
    private user_age: UserAge,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const userExists = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: createUserDto.email },
          { username: createUserDto.username },
        ],
      },
    });

    if (userExists) {
      throw new UserAlreadyExistsException();
    }

    const response = await this.getCep.getCep(createUserDto.cep);

    if (response.requiresManualAddress) {
      if (!createUserDto.street || !createUserDto.neighborhood) {
        throw new InvalidUserCepException();
      }
    }

    const userAge = this.user_age.getAge(createUserDto.birthDate);

    if (!userAge) {
      throw new DateInvalidException();
    }

    const street: string = response.logradouro || createUserDto.street || '';
    const neighborhood: string =
      response.bairro || createUserDto.neighborhood || '';

    const user = await this.prisma.user.create({
      data: {
        name: createUserDto.name,
        username: createUserDto.username,
        email: createUserDto.email,
        password: await hashPassword(createUserDto.password),
        birthDate: createUserDto.birthDate,
        avatar: createUserDto.avatar,
        cep: createUserDto.cep,
        age: userAge,
        cellphone: createUserDto.cellphone,
        localization: {
          create: {
            state: response.estado,
            city: response.localidade,
            street,
            number: createUserDto.number,
            neighborhood,
          },
        },
      },
    });

    await this.email.sendEmail(createUserDto.email, user.id);

    return 'Usuário criado com sucesso!';
  }

  async search(query: string) {
    if (!query || query.length < 2) return [];

    return this.prisma.user.findMany({
      where: {
        username: { contains: query, mode: 'insensitive' },
      },
      select: {
        id: true,
        username: true,
        name: true,
        avatar: true,
      },
      take: 10,
    });
  }

  async findOne(id: string) {
    return await this.prisma.user.findUnique({
      where: { id },
      include: {
        localization: true,

        tickets: {
          include: {
            ticketType: {
              include: {
                event: true,
              },
            },
          },
        },

        events: {
          include: {
            ticketType: {
              include: {
                tickets: true,
              },
            },
          },
        },
      },
    });
  }

  async verifyEmail(code: string) {
    const user = await this.prisma.user_verification.findUnique({
      where: { code },
    });

    if (!user) {
      throw new EmailOrCodeInvalidException();
    }

    if (Date.now() - user.createdAt.getTime() > VERIFICATION_TTL_MS) {
      await this.prisma.user_verification.delete({ where: { id: user.id } });
      throw new EmailOrCodeInvalidException();
    }

    if (user.newEmail) {
      const emailTaken = await this.prisma.user.findFirst({
        where: { email: user.newEmail, NOT: { id: user.userId } },
      });

      if (emailTaken) {
        await this.prisma.user_verification.delete({ where: { id: user.id } });
        throw new UserAlreadyExistsException();
      }

      // Troca o e-mail e encerra todas as sessões: quem estava logado
      // entra de novo com o e-mail novo.
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: user.userId },
          data: { email: user.newEmail, isVerified: true },
        }),
        this.prisma.sessionList.deleteMany({ where: { userId: user.userId } }),
        this.prisma.user_verification.delete({ where: { id: user.id } }),
      ]);

      return 'Email alterado com sucesso! Entre de novo com o novo email.';
    }

    await this.prisma.user.update({
      where: { id: user.userId },
      data: { isVerified: true },
    });

    await this.prisma.user_verification.delete({
      where: { id: user.id },
    });
    return `Email verificado com sucesso!`;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    // Sem data de nascimento no corpo, a idade não muda. Antes, a idade era
    // calculada de uma data vazia e a pessoa virava menor de idade.
    const userAge = updateUserDto.birthDate
      ? this.user_age.getAge(updateUserDto.birthDate)
      : undefined;

    if (updateUserDto.username) {
      const usernameTaken = await this.prisma.user.findFirst({
        where: { username: updateUserDto.username, NOT: { id } },
      });

      if (usernameTaken) {
        throw new UserAlreadyExistsException();
      }
    }

    await this.prisma.user.update({
      where: { id },
      data: {
        name: updateUserDto.name,
        username: updateUserDto.username,
        birthDate: updateUserDto.birthDate,
        avatar: updateUserDto.avatar,
        cep: updateUserDto.cep,
        age: userAge,
      },
    });

    return `Usuário atualizado com sucesso!`;
  }

  // Troca de e-mail: confere a senha, guarda o e-mail novo como pendente e
  // manda o link para ele. O e-mail só muda quando o link é confirmado.
  async requestEmailChange(id: string, newEmail: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      omit: { password: false },
    });

    if (!user || !(await verify(user.password, password))) {
      throw new InvalidPasswordException();
    }

    const email = newEmail.trim();

    if (email === user.email) {
      throw new BadRequestException('Este já é o seu email.');
    }

    const emailTaken = await this.prisma.user.findUnique({ where: { email } });

    if (emailTaken) {
      throw new UserAlreadyExistsException();
    }

    await this.email.sendEmail(user.email, user.id, email);

    return 'Enviamos um link de confirmação para o novo email.';
  }

  async findByEmail(email: string) {
    return await this.prisma.user.findUnique({
      where: { email },
      select: { isVerified: true },
    });
  }

  async updatePassword(id: string, password: string, oldPasswordUser: string) {
    const oldPasswordDB = await this.prisma.user.findUnique({
      where: { id },
      omit: { password: false },
    });

    if (!oldPasswordDB) {
      throw new InvalidPasswordException();
    }

    const passwordMatch = await verify(oldPasswordDB.password, oldPasswordUser);

    if (!passwordMatch) {
      throw new InvalidPasswordException();
    }

    await this.prisma.sessionList.deleteMany({
      where: { userId: id },
    });

    await this.prisma.user.update({
      where: { id },
      data: {
        password: await hashPassword(password),
      },
    });

    return `Senha atualizada com sucesso!`;
  }

  async remove(id: string, token: string) {
    await this.prisma.user.delete({
      where: { id },
    });

    await this.prisma.sessionList.deleteMany({
      where: { token },
    });

    return `Excluído com sucesso!`;
  }
}
