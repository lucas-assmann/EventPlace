import { BadRequestException, Injectable } from '@nestjs/common';
import { verify } from '@node-rs/argon2';
import { EmailService } from 'src/utils/email';
import { GetCep } from 'src/utils/get.cep.utils';
import { UserAge } from 'src/utils/user.age';
import { isDemoAccount } from 'src/seed/demo-accounts';
import {
  AccountWithActiveSalesException,
  DemoAccountLockedException,
  DateInvalidException,
  EmailOrCodeInvalidException,
  InvalidPasswordException,
  InvalidUserCepException,
  UserAlreadyExistsException,
} from '../errors/user.error';
import { Prisma } from 'generated/prisma/client';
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
          { email: { equals: createUserDto.email, mode: 'insensitive' } },
          { username: createUserDto.username },
          // O celular também é único; sem esta conferência, o banco recusava
          // o cadastro com erro 500.
          { cellphone: createUserDto.cellphone },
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
        isVerified: this.email.verificationDisabled,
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
            complement: createUserDto.complement || null,
            neighborhood,
          },
        },
      },
    });

    if (this.email.verificationDisabled) {
      return { message: 'Usuário criado com sucesso!', verified: true };
    }

    await this.email.sendEmail(createUserDto.email, user.id);

    return { message: 'Usuário criado com sucesso!', verified: false };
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

        // As cortesias que o organizador separa não são ingressos dele.
        tickets: {
          where: { isCourtesy: false },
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

    if (updateUserDto.username || updateUserDto.cellphone) {
      const taken = await this.prisma.user.findFirst({
        where: {
          NOT: { id },
          OR: [
            ...(updateUserDto.username
              ? [{ username: updateUserDto.username }]
              : []),
            ...(updateUserDto.cellphone
              ? [{ cellphone: updateUserDto.cellphone }]
              : []),
          ],
        },
      });

      if (taken) {
        throw new UserAlreadyExistsException();
      }
    }

    // CEP e número ficam no endereço do usuário. Antes, o telefone e o
    // número eram ignorados e o endereço nunca acompanhava o CEP novo.
    const current = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: { localization: true },
    });
    const currentAddress = current.localization[0];
    let localization: Prisma.UserUpdateInput['localization'];

    if (updateUserDto.cep && updateUserDto.cep !== current.cep) {
      const response = await this.getCep.getCep(updateUserDto.cep);
      localization = {
        deleteMany: {},
        create: {
          state: response.estado,
          city: response.localidade,
          street: response.logradouro || currentAddress?.street || '',
          number: updateUserDto.number ?? currentAddress?.number ?? '',
          complement:
            updateUserDto.complement !== undefined
              ? updateUserDto.complement || null
              : (currentAddress?.complement ?? null),
          neighborhood: response.bairro || currentAddress?.neighborhood || '',
        },
      };
    } else if (
      currentAddress &&
      (updateUserDto.number || updateUserDto.complement !== undefined)
    ) {
      localization = {
        update: {
          where: { id: currentAddress.id },
          data: {
            ...(updateUserDto.number ? { number: updateUserDto.number } : {}),
            ...(updateUserDto.complement !== undefined
              ? { complement: updateUserDto.complement || null }
              : {}),
          },
        },
      };
    }

    await this.prisma.user.update({
      where: { id },
      data: {
        name: updateUserDto.name,
        username: updateUserDto.username,
        birthDate: updateUserDto.birthDate,
        avatar: updateUserDto.avatar,
        cep: updateUserDto.cep,
        cellphone: updateUserDto.cellphone,
        age: userAge,
        localization,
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

    if (isDemoAccount(user.email)) {
      throw new DemoAccountLockedException();
    }

    const email = newEmail.trim();

    if (email === user.email) {
      throw new BadRequestException('Este já é o seu email.');
    }

    const emailTaken = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });

    if (emailTaken) {
      throw new UserAlreadyExistsException();
    }

    if (this.email.verificationDisabled) {
      await this.prisma.user.update({ where: { id }, data: { email } });
      return { message: 'Email atualizado.', pending: false };
    }

    await this.email.sendEmail(user.email, user.id, email);

    return {
      message: 'Enviamos um link de confirmação para o novo email.',
      pending: true,
    };
  }

  async findByEmail(email: string) {
    return await this.prisma.user.findFirst({
      where: { email: { equals: email?.trim() ?? '', mode: 'insensitive' } },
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

    if (isDemoAccount(oldPasswordDB.email)) {
      throw new DemoAccountLockedException();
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
    const account = await this.prisma.user.findUnique({ where: { id } });
    if (account && isDemoAccount(account.email)) {
      throw new DemoAccountLockedException();
    }

    // Excluir a conta apaga em cascata os eventos dela e os ingressos que os
    // clientes compraram. Só é possível depois que esses eventos terminam.
    const activeSales = await this.prisma.ticket.count({
      where: {
        status: { not: 'CANCELLED' },
        isCourtesy: false,
        ticketType: {
          event: { userId: id, status: { not: 'FINISHED' } },
        },
      },
    });

    if (activeSales > 0) {
      throw new AccountWithActiveSalesException();
    }

    await this.prisma.user.delete({
      where: { id },
    });

    await this.prisma.sessionList.deleteMany({
      where: { token },
    });

    return `Excluído com sucesso!`;
  }
}
