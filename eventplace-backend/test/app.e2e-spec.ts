import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma.service';
import { EmailService } from '../src/utils/email';

// Jornada completa contra um banco de verdade: cadastro, evento, compra,
// pagamento, reserva vencida, cortesia, check-in, edição e avaliação.
// Só roda com DATABASE_URL_TEST (ver test/e2e-env.ts). As contas criadas
// são apagadas no fim, e os eventos vão junto, em cascata.
const describeWithDatabase = process.env.DATABASE_URL_TEST
  ? describe
  : describe.skip;

// Campos das respostas que o teste lê.
interface ApiBody {
  id: string;
  title: string;
  entryCode: string;
  error: string;
  buyerName: string;
  canRate: boolean;
  qrcode: string;
  status: string;
  acess_token: string;
  localization: { complement: string | null }[];
  ticketType: { id: string }[];
}

const bodyOf = (res: { body: unknown }) => res.body as ApiBody;
const listOf = (res: { body: unknown }) => res.body as ApiBody[];

const stamp = Date.now();
const short = String(stamp).slice(-7);
const inDays = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();

describeWithDatabase('EventPlace (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const emails: string[] = [];

  const api = () => request(app.getHttpServer());

  async function signUp(tag: string, phoneDigit: string) {
    const email = `ep-e2e-${tag}-${stamp}@example.com`;
    emails.push(email);

    await api()
      .post('/user')
      .send({
        name: `E2E ${tag}`,
        username: `e2e${tag}${short}`,
        email,
        password: 'senha-teste-123',
        birthDate: '1995-05-10',
        cep: '01310100',
        number: '100',
        cellphone: `119${short}${phoneDigit}`,
      })
      .expect(201);

    // O link de verificação sairia por e-mail; aqui o código vem do banco.
    const user = await prisma.user.findUniqueOrThrow({
      where: { email },
      include: { verification: true },
    });
    await api()
      .get('/user/verify')
      .query({ code: user.verification[0].code })
      .expect(200);

    const login = await api()
      .post('/auth/login')
      .send({ email, password: 'senha-teste-123' })
      .expect(201);

    return bodyOf(login).acess_token;
  }

  let organizer: string;
  let buyer: string;
  let eventId: string;
  let ticketTypeId: string;
  let paidEntryCode: string;

  beforeAll(async () => {
    // Nenhum e-mail sai durante o teste.
    jest
      .spyOn(
        EmailService.prototype as unknown as { deliver: () => Promise<void> },
        'deliver',
      )
      .mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    organizer = await signUp('org', '1');
    buyer = await signUp('cli', '2');
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
    await app?.close();
  });

  it('organizador cria o evento', async () => {
    const title = `E2E Show ${stamp}`;
    await api()
      .post('/event')
      .auth(organizer, { type: 'bearer' })
      .send({
        title,
        description: 'Evento do teste de ponta a ponta',
        date: inDays(10),
        endAt: inDays(11),
        appropriate_age: 'EVERYONE',
        max_person_quantity: 10,
        cep: '01310100',
        number: '10',
        complement: 'Sala 1',
        cellphone: '11999990000',
        ticketType: [{ name: 'Pista', price: 50, quantity: 5 }],
      })
      .expect(201);

    const mine = await api()
      .get('/event/my')
      .auth(organizer, { type: 'bearer' })
      .expect(200);
    const event = listOf(mine).find((e) => e.title === title)!;
    eventId = event.id;
    ticketTypeId = event.ticketType[0].id;
  });

  it('a resposta nunca traz o hash da senha', async () => {
    const res = await api()
      .get(`/event/${eventId}`)
      .auth(buyer, { type: 'bearer' })
      .expect(200);

    expect(JSON.stringify(res.body)).not.toContain('password');
    expect(bodyOf(res).localization[0].complement).toBe('Sala 1');
  });

  it('organizador não compra ingresso do próprio evento', async () => {
    const res = await api()
      .post('/ticket')
      .auth(organizer, { type: 'bearer' })
      .send({ ticketTypeId })
      .expect(422);

    expect(bodyOf(res).error).toBe('OWNER_CANNOT_BUY');
  });

  it('cliente compra, paga e recebe o código de entrada', async () => {
    const ticket = await api()
      .post('/ticket')
      .auth(buyer, { type: 'bearer' })
      .send({ ticketTypeId })
      .expect(201);

    const qr = await api()
      .get(`/ticket/qrcode/generate/${bodyOf(ticket).id}`)
      .auth(buyer, { type: 'bearer' })
      .expect(200);
    expect(bodyOf(qr).qrcode).toMatch(/^data:image\/png/);

    const { paymentCode } = await prisma.ticket.findUniqueOrThrow({
      where: { id: bodyOf(ticket).id },
    });
    await api()
      .get('/ticket/payment/confirm')
      .query({ code: paymentCode })
      .auth(buyer, { type: 'bearer' })
      .expect(200);

    paidEntryCode = bodyOf(ticket).entryCode;
    const mine = await api()
      .get('/ticket/my')
      .auth(buyer, { type: 'bearer' })
      .expect(200);
    expect(listOf(mine)[0].status).toBe('CONFIRMED');
  });

  it('a reserva sem pagamento vence em 10 minutos e devolve o estoque', async () => {
    const ticket = await api()
      .post('/ticket')
      .auth(buyer, { type: 'bearer' })
      .send({ ticketTypeId })
      .expect(201);
    const before = await prisma.ticketType.findUniqueOrThrow({
      where: { id: ticketTypeId },
    });

    await prisma.ticket.update({
      where: { id: bodyOf(ticket).id },
      data: { createdAt: new Date(Date.now() - 11 * 60000) },
    });

    const res = await api()
      .get(`/ticket/qrcode/generate/${bodyOf(ticket).id}`)
      .auth(buyer, { type: 'bearer' })
      .expect(422);
    expect(bodyOf(res).error).toBe('TICKET_EXPIRED');

    const after = await prisma.ticketType.findUniqueOrThrow({
      where: { id: ticketTypeId },
    });
    expect(after.quantity).toBe(before.quantity + 1);
  });

  it('com venda, a data fica travada e a descrição continua livre', async () => {
    const locked = await api()
      .patch(`/event/${eventId}`)
      .auth(organizer, { type: 'bearer' })
      .send({ date: inDays(20) })
      .expect(422);
    expect(bodyOf(locked).error).toBe('EVENT_HAS_SALES');

    await api()
      .patch(`/event/${eventId}`)
      .auth(organizer, { type: 'bearer' })
      .send({ description: 'Descrição nova depois da venda' })
      .expect(200);
  });

  it('organizador separa uma cortesia, e o convidado entra no check-in', async () => {
    const courtesy = await api()
      .post('/ticket/courtesy')
      .auth(organizer, { type: 'bearer' })
      .send({ ticketTypeId, guestName: 'Convidada E2E' })
      .expect(201);

    await api()
      .patch(`/event/${eventId}/start`)
      .auth(organizer, { type: 'bearer' })
      .expect(200);

    const preview = await api()
      .post('/ticket/checkin/preview')
      .auth(organizer, { type: 'bearer' })
      .send({ entryCode: bodyOf(courtesy).entryCode, eventId })
      .expect(201);
    expect(bodyOf(preview).buyerName).toBe('Convidada E2E');

    await api()
      .post('/ticket/checkin')
      .auth(organizer, { type: 'bearer' })
      .send({ entryCode: bodyOf(courtesy).entryCode, eventId })
      .expect(201);
  });

  it('check-in do cliente vale uma vez só', async () => {
    await api()
      .post('/ticket/checkin')
      .auth(organizer, { type: 'bearer' })
      .send({ entryCode: paidEntryCode.toLowerCase(), eventId })
      .expect(201);

    await api()
      .post('/ticket/checkin')
      .auth(organizer, { type: 'bearer' })
      .send({ entryCode: paidEntryCode, eventId })
      .expect(422);
  });

  it('só o organizador faz o check-in', async () => {
    await api()
      .post('/ticket/checkin')
      .auth(buyer, { type: 'bearer' })
      .send({ entryCode: paidEntryCode, eventId })
      .expect(403);
  });

  it('depois do fim, o cliente avalia e a nota do organizador muda', async () => {
    await api()
      .patch(`/event/${eventId}/finish`)
      .auth(organizer, { type: 'bearer' })
      .expect(200);

    const can = await api()
      .get(`/rating/can-rate/${eventId}`)
      .auth(buyer, { type: 'bearer' })
      .expect(200);
    expect(bodyOf(can).canRate).toBe(true);

    await api()
      .post('/rating')
      .auth(buyer, { type: 'bearer' })
      .send({ eventId, stars: 4, comment: 'Muito bom' })
      .expect(201);

    const event = await prisma.event.findUniqueOrThrow({
      where: { id: eventId },
      include: { user: true },
    });
    expect(event.user.rating).toBe(4);
  });

  it('evento encerrado não vende mais', async () => {
    const res = await api()
      .post('/ticket')
      .auth(buyer, { type: 'bearer' })
      .send({ ticketTypeId })
      .expect(422);
    expect(bodyOf(res).error).toBe('EVENT_CLOSED');
  });
});
