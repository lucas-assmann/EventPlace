import { JwtService } from '@nestjs/jwt';
import { verify } from '@node-rs/argon2';
import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { AuthService } from './auth.service';

jest.mock('@node-rs/argon2', () => ({ verify: jest.fn() }));

const verifyMock = verify as jest.MockedFunction<typeof verify>;
const credentials = { email: 'cliente@example.com', password: 'senha-certa' };
const user = {
  id: 'cliente',
  email: credentials.email,
  password: 'hash',
  isVerified: true,
};

describe('AuthService - login', () => {
  let prisma: FakePrisma;
  let email: { sendEmail: jest.Mock };
  let jwt: { signAsync: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    prisma = fakePrisma();
    email = { sendEmail: jest.fn() };
    jwt = { signAsync: jest.fn().mockResolvedValue('token') };
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
      email as unknown as EmailService,
    );
    prisma.sessionList.create.mockImplementation(
      ({ data }: { data: { token: string } }) => data,
    );
  });

  it('entra com e-mail e senha certos e cria uma sessão', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    verifyMock.mockResolvedValue(true);

    await expect(service.validateUser(credentials)).resolves.toEqual({
      acess_token: 'token',
    });
    expect(prisma.sessionList.create).toHaveBeenCalled();
  });

  it('cada login gera um token único (jwtid)', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    verifyMock.mockResolvedValue(true);

    await service.validateUser(credentials);
    await service.validateUser(credentials);

    const [first, second] = jwt.signAsync.mock.calls.map(
      ([, options]: [unknown, { jwtid: string }]) => options.jwtid,
    );
    expect(first).not.toBe(second);
  });

  it('senha errada e e-mail inexistente têm a mesma resposta', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);
    verifyMock.mockResolvedValue(false);
    const wrongPassword = await service
      .validateUser(credentials)
      .catch((error: unknown) => error);

    prisma.user.findUnique.mockResolvedValueOnce(null);
    const unknownEmail = await service
      .validateUser(credentials)
      .catch((error: unknown) => error);

    expect(wrongPassword).toEqual(unknownEmail);
    expect(prisma.sessionList.create).not.toHaveBeenCalled();
  });

  it('confere a senha antes de dizer que a conta não foi verificada', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...user, isVerified: false });
    verifyMock.mockResolvedValue(false);

    await expect(service.validateUser(credentials)).rejects.not.toMatchObject({
      response: { error: 'NEEDED_VALIDATION' },
    });
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('conta não verificada com a senha certa recebe um link novo', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...user, isVerified: false });
    verifyMock.mockResolvedValue(true);

    await expect(service.validateUser(credentials)).rejects.toBeDefined();
    expect(email.sendEmail).toHaveBeenCalledWith(user.email, user.id);
    expect(prisma.sessionList.create).not.toHaveBeenCalled();
  });
});
