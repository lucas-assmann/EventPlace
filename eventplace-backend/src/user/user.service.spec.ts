import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { GetCep } from 'src/utils/get.cep.utils';
import { UserAge } from 'src/utils/user.age';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { UserService } from './user.service';
import { hashPassword } from '../utils/hash.password';

const yearsAgo = (years: number) => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date;
};

describe('UserAge', () => {
  const userAge = new UserAge();

  it('18 anos é adulto e 17 é menor', () => {
    expect(userAge.getAge(yearsAgo(18))).toBe('ADULT');
    expect(userAge.getAge(yearsAgo(17))).toBe('MINOR');
  });

  it('recusa data de nascimento no futuro', () => {
    expect(() => userAge.getAge(yearsAgo(-1))).toThrow();
  });
});

describe('UserService - perfil', () => {
  let prisma: FakePrisma;
  let service: UserService;

  beforeEach(() => {
    prisma = fakePrisma();
    service = new UserService(
      prisma as unknown as PrismaService,
      {} as GetCep,
      {} as EmailService,
      new UserAge(),
    );
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.findUniqueOrThrow.mockResolvedValue({
      id: 'cliente',
      cep: '01310100',
      localization: [{ id: 'endereco', number: '100', complement: null }],
    });
  });

  it('sem data de nascimento, a idade não muda', async () => {
    await service.update('cliente', { name: 'Novo nome' });

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ age: undefined }) as unknown,
      }),
    );
  });

  it('com data de nascimento, recalcula a idade', async () => {
    await service.update('cliente', { birthDate: yearsAgo(30) });

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ age: 'ADULT' }) as unknown,
      }),
    );
  });

  it('username repetido responde 409', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'outra-pessoa' });

    await expect(
      service.update('cliente', { username: 'ocupado' }),
    ).rejects.toMatchObject({ status: 409 });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('troca o número e o complemento sem mexer no CEP', async () => {
    await service.update('cliente', { number: '200', complement: 'Apto 3' });

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          localization: {
            update: {
              where: { id: 'endereco' },
              data: { number: '200', complement: 'Apto 3' },
            },
          },
        }) as unknown,
      }),
    );
  });
});

describe('UserService - sem confirmação por e-mail (EMAIL_VERIFICATION=off)', () => {
  let prisma: FakePrisma;
  let sendEmail: jest.Mock;

  const build = (verificationDisabled: boolean) => {
    prisma = fakePrisma();
    sendEmail = jest.fn();
    return new UserService(
      prisma as unknown as PrismaService,
      {
        getCep: jest.fn().mockResolvedValue({
          estado: 'SP',
          localidade: 'São Paulo',
          logradouro: 'Av. Paulista',
          bairro: 'Bela Vista',
        }),
      } as unknown as GetCep,
      { verificationDisabled, sendEmail } as unknown as EmailService,
      new UserAge(),
    );
  };

  const newUser = {
    name: 'Cliente',
    username: 'cliente',
    email: 'cliente@exemplo.com',
    password: 'Senha@123',
    birthDate: yearsAgo(25),
    cep: '01310100',
    cellphone: '11999999999',
    number: '100',
  };

  it('desligada, o cadastro já nasce confirmado e nenhum e-mail sai', async () => {
    const service = build(true);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: 'novo' });

    await expect(service.create(newUser as never)).resolves.toEqual({
      message: 'Usuário criado com sucesso!',
      verified: true,
    });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isVerified: true }) as unknown,
      }),
    );
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('ligada, o cadastro espera a confirmação e manda o link', async () => {
    const service = build(false);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: 'novo' });

    await expect(service.create(newUser as never)).resolves.toMatchObject({
      verified: false,
    });
    expect(sendEmail).toHaveBeenCalledWith('cliente@exemplo.com', 'novo');
  });

  it('desligada, a troca de e-mail vale na hora, depois da senha', async () => {
    const service = build(true);
    prisma.user.findUnique
      .mockResolvedValueOnce({
        id: 'cliente',
        email: 'antigo@exemplo.com',
        password: await hashPassword('Senha@123'),
      })
      .mockResolvedValueOnce(null);

    await expect(
      service.requestEmailChange('cliente', 'novo@exemplo.com', 'Senha@123'),
    ).resolves.toEqual({ message: 'Email atualizado.', pending: false });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'cliente' },
      data: { email: 'novo@exemplo.com' },
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe('UserService - cadastro e exclusão', () => {
  let prisma: FakePrisma;
  let service: UserService;

  beforeEach(() => {
    prisma = fakePrisma();
    service = new UserService(
      prisma as unknown as PrismaService,
      {} as GetCep,
      {} as EmailService,
      new UserAge(),
    );
  });

  it('cadastro com celular de outra conta responde 409, e não 500', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'outra' });

    await expect(
      service.create({
        email: 'nova@exemplo.com',
        username: 'nova',
        cellphone: '11999999999',
      } as never),
    ).rejects.toMatchObject({ status: 409 });
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: {
        OR: expect.arrayContaining([{ cellphone: '11999999999' }]) as unknown,
      },
    });
  });

  it('não exclui a conta com venda em evento que não terminou', async () => {
    prisma.ticket.count.mockResolvedValue(2);

    await expect(service.remove('organizador', 'token')).rejects.toMatchObject({
      response: { error: 'ACCOUNT_WITH_ACTIVE_SALES' },
    });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('exclui a conta sem venda pendente', async () => {
    prisma.ticket.count.mockResolvedValue(0);

    await service.remove('cliente', 'token');
    expect(prisma.user.delete).toHaveBeenCalledWith({
      where: { id: 'cliente' },
    });
  });
});

describe('UserService - contas de demonstração', () => {
  let prisma: FakePrisma;
  let service: UserService;

  beforeEach(async () => {
    prisma = fakePrisma();
    service = new UserService(
      prisma as unknown as PrismaService,
      {} as GetCep,
      {} as EmailService,
      new UserAge(),
    );
    prisma.user.findUnique.mockResolvedValue({
      id: 'demo',
      email: 'cliente@eventplace.demo',
      password: await hashPassword('demo1234'),
    });
  });

  it('não troca a senha', async () => {
    await expect(
      service.updatePassword('demo', 'outra-senha', 'demo1234'),
    ).rejects.toMatchObject({ response: { error: 'DEMO_ACCOUNT_LOCKED' } });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('não troca o e-mail', async () => {
    await expect(
      service.requestEmailChange('demo', 'novo@exemplo.com', 'demo1234'),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('não é excluída', async () => {
    await expect(service.remove('demo', 'token')).rejects.toMatchObject({
      status: 403,
    });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });
});
