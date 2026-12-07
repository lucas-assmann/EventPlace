import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { GetCep } from 'src/utils/get.cep.utils';
import { UserAge } from 'src/utils/user.age';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { UserService } from './user.service';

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
