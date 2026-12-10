import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { generateQRCode } from 'src/utils/qr.generator';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { TicketService } from './ticket.service';

const OWNER = 'organizador';
const BUYER = 'cliente';

const yearsAgo = (years: number) => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  date.setDate(date.getDate() - 1);
  return date;
};

function ticketTypeWith(event: Record<string, unknown> = {}) {
  return {
    id: 'tipo',
    eventId: 'evento',
    event: {
      id: 'evento',
      userId: OWNER,
      status: 'WILL_HAPPEN',
      appropriate_age: 'EVERYONE',
      max_person_quantity: 100,
      endAt: new Date(Date.now() + 86400000),
      ...event,
    },
  };
}

// Ingresso como o check-in o encontra: com o tipo e o evento.
function checkinTicket(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ingresso',
    status: 'CONFIRMED',
    entryStatus: 'NOT_ENTERED',
    isCourtesy: false,
    guestName: null,
    user: { name: 'Cliente', email: 'cliente@example.com' },
    ticketType: {
      name: 'Pista',
      price: 50,
      eventId: 'evento',
      event: { userId: OWNER, status: 'ONGOING' },
    },
    ...overrides,
  };
}

describe('TicketService', () => {
  let prisma: FakePrisma;
  let email: { sendTicketEmail: jest.Mock };
  let service: TicketService;

  beforeEach(() => {
    prisma = fakePrisma();
    email = { sendTicketEmail: jest.fn() };
    service = new TicketService(
      prisma as unknown as PrismaService,
      {} as generateQRCode,
      email as unknown as EmailService,
    );
  });

  describe('compra', () => {
    beforeEach(() => {
      prisma.ticket.count.mockResolvedValue(0);
      prisma.ticketType.updateMany.mockResolvedValue({ count: 1 });
      prisma.ticket.create.mockImplementation(
        ({ data }: { data: Record<string, unknown> }) => ({
          id: 'novo',
          ...data,
        }),
      );
    });

    it('cria o ingresso pendente com um código de entrada novo', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());

      const first = await service.create({ ticketTypeId: 'tipo' }, BUYER);
      const second = await service.create({ ticketTypeId: 'tipo' }, BUYER);

      expect(first.userId).toBe(BUYER);
      expect(first.entryCode).toMatch(/^[0-9A-F]+$/);
      expect(first.entryCode).not.toBe(second.entryCode);
    });

    it('desce o estoque só se ainda houver ingresso', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());

      await service.create({ ticketTypeId: 'tipo' }, BUYER);

      expect(prisma.ticketType.updateMany).toHaveBeenCalledWith({
        where: { id: 'tipo', quantity: { gt: 0 } },
        data: { quantity: { decrement: 1 } },
      });
    });

    it('recusa quando o tipo de ingresso não existe', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ status: 404 });
    });

    it('recusa a compra de um evento encerrado', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ status: 'FINISHED' }),
      );

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ response: { error: 'EVENT_CLOSED' } });
    });

    it('recusa a compra do organizador no próprio evento', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());

      await expect(
        service.create({ ticketTypeId: 'tipo' }, OWNER),
      ).rejects.toMatchObject({ response: { error: 'OWNER_CANNOT_BUY' } });
    });

    it('recusa menor de idade em evento para adultos', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ appropriate_age: 'ADULT' }),
      );
      prisma.user.findUnique.mockResolvedValue({
        age: 'ADULT',
        birthDate: yearsAgo(17),
      });

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ status: 422 });
      expect(prisma.ticket.create).not.toHaveBeenCalled();
    });

    it('quem fez 18 anos depois do cadastro compra, mesmo com a faixa antiga', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ appropriate_age: 'ADULT' }),
      );
      prisma.user.findUnique.mockResolvedValue({
        age: 'MINOR',
        birthDate: yearsAgo(18),
      });
      prisma.ticket.count.mockResolvedValue(0);
      prisma.ticketType.updateMany.mockResolvedValue({ count: 1 });

      await service.create({ ticketTypeId: 'tipo' }, BUYER);
      expect(prisma.ticket.create).toHaveBeenCalled();
    });

    it('recusa compra de evento que já terminou, mesmo sem ter sido finalizado', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ endAt: new Date(Date.now() - 60000) }),
      );

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ response: { error: 'EVENT_ENDED' } });
    });

    it('recusa quando o evento está lotado, mesmo com estoque', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ max_person_quantity: 2 }),
      );
      prisma.ticket.count.mockResolvedValue(2);

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ response: { error: 'EVENT_FULL' } });
      expect(prisma.ticketType.updateMany).not.toHaveBeenCalled();
    });

    it('recusa quando o tipo de ingresso esgotou', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());
      prisma.ticketType.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.create({ ticketTypeId: 'tipo' }, BUYER),
      ).rejects.toMatchObject({ status: 422 });
      expect(prisma.ticket.create).not.toHaveBeenCalled();
    });
  });

  describe('confirmação do pagamento', () => {
    const pending = {
      id: 'ingresso',
      status: 'PENDING',
      createdAt: new Date(),
      entryCode: 'ABC123',
    };

    it('confirma dentro do prazo e manda o e-mail com o código de entrada', async () => {
      prisma.ticket.findFirst.mockResolvedValue(pending);
      prisma.ticket.updateMany.mockResolvedValue({ count: 1 });
      prisma.user.findUnique.mockResolvedValue({
        email: 'cliente@example.com',
        name: 'Cliente',
      });
      prisma.ticket.findUnique.mockResolvedValue({
        entryCode: 'ABC123',
        ticketType: {
          name: 'Pista',
          price: { toNumber: () => 50 },
          event: { title: 'Show', date: new Date() },
        },
      });

      await service.ConfirmPayment('codigo', BUYER);

      expect(prisma.ticket.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 'ingresso',
            status: 'PENDING',
          }) as unknown,
          data: { status: 'CONFIRMED' },
        }),
      );
      expect(email.sendTicketEmail).toHaveBeenCalledWith(
        expect.objectContaining({ entryCode: 'ABC123' }),
      );
    });

    it('recusa o pagamento de uma reserva vencida', async () => {
      prisma.ticket.findFirst.mockResolvedValue({
        ...pending,
        status: 'CANCELLED',
      });

      await expect(
        service.ConfirmPayment('codigo', BUYER),
      ).rejects.toMatchObject({ response: { error: 'TICKET_EXPIRED' } });
    });

    it('recusa quando o prazo vence entre a busca e a confirmação', async () => {
      prisma.ticket.findFirst.mockResolvedValue(pending);
      prisma.ticket.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.ConfirmPayment('codigo', BUYER),
      ).rejects.toMatchObject({ response: { error: 'TICKET_EXPIRED' } });
      expect(email.sendTicketEmail).not.toHaveBeenCalled();
    });

    it('não confirma duas vezes', async () => {
      prisma.ticket.findFirst.mockResolvedValue({
        ...pending,
        status: 'CONFIRMED',
      });

      await expect(
        service.ConfirmPayment('codigo', BUYER),
      ).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('check-in', () => {
    it('libera a entrada e procura o código em maiúsculas', async () => {
      prisma.ticket.findUnique.mockResolvedValue(checkinTicket());
      prisma.ticket.updateMany.mockResolvedValue({ count: 1 });

      await service.checkin(' abc123 ', 'evento', OWNER);

      expect(prisma.ticket.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { entryCode: 'ABC123' } }),
      );
      expect(prisma.ticket.updateMany).toHaveBeenCalledWith({
        where: { id: 'ingresso', entryStatus: 'NOT_ENTERED' },
        data: { entryStatus: 'ENTERED', checkedInAt: expect.any(Date) as Date },
      });
    });

    it('recusa a segunda entrada com o mesmo código', async () => {
      prisma.ticket.findUnique.mockResolvedValue(checkinTicket());
      prisma.ticket.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.checkin('ABC123', 'evento', OWNER),
      ).rejects.toMatchObject({ status: 422 });
    });

    it('recusa o ingresso de outro evento', async () => {
      prisma.ticket.findUnique.mockResolvedValue(checkinTicket());

      await expect(
        service.checkin('ABC123', 'outro-evento', OWNER),
      ).rejects.toMatchObject({
        response: { error: 'TICKET_FROM_OTHER_EVENT' },
      });
    });

    it('recusa quem não é o organizador', async () => {
      prisma.ticket.findUnique.mockResolvedValue(checkinTicket());

      await expect(
        service.checkin('ABC123', 'evento', 'outra-pessoa'),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('recusa com o evento fora de andamento', async () => {
      prisma.ticket.findUnique.mockResolvedValue(
        checkinTicket({
          ticketType: {
            eventId: 'evento',
            event: { userId: OWNER, status: 'WILL_HAPPEN' },
          },
        }),
      );

      await expect(
        service.checkin('ABC123', 'evento', OWNER),
      ).rejects.toMatchObject({ response: { error: 'EVENT_NOT_ONGOING' } });
    });

    it('recusa ingresso não pago', async () => {
      prisma.ticket.findUnique.mockResolvedValue(
        checkinTicket({ status: 'PENDING' }),
      );

      await expect(
        service.checkin('ABC123', 'evento', OWNER),
      ).rejects.toMatchObject({ status: 422 });
      expect(prisma.ticket.updateMany).not.toHaveBeenCalled();
    });

    it('a prévia mostra o convidado da cortesia, sem preço', async () => {
      prisma.ticket.findUnique.mockResolvedValue(
        checkinTicket({ isCourtesy: true, guestName: 'Ana' }),
      );

      const preview = await service.getTicketByEntryCode(
        'ABC123',
        OWNER,
        'evento',
      );

      expect(preview).toMatchObject({
        buyerName: 'Ana',
        buyerEmail: null,
        isCourtesy: true,
        price: 0,
      });
      expect(prisma.ticket.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('cortesias', () => {
    it('cria a cortesia confirmada, no nome do organizador', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());
      prisma.ticket.count.mockResolvedValue(0);
      prisma.ticketType.updateMany.mockResolvedValue({ count: 1 });
      prisma.ticket.create.mockImplementation(
        ({ data }: { data: Record<string, unknown> }) => data,
      );

      const courtesy = await service.createCourtesy(
        { ticketTypeId: 'tipo', guestName: '  Ana  ' },
        OWNER,
      );

      expect(courtesy).toMatchObject({
        userId: OWNER,
        status: 'CONFIRMED',
        isCourtesy: true,
        guestName: 'Ana',
      });
    });

    it('só o organizador cria cortesia', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(ticketTypeWith());

      await expect(
        service.createCourtesy(
          { ticketTypeId: 'tipo', guestName: 'Ana' },
          BUYER,
        ),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('cortesia também respeita a lotação', async () => {
      prisma.ticketType.findUnique.mockResolvedValue(
        ticketTypeWith({ max_person_quantity: 1 }),
      );
      prisma.ticket.count.mockResolvedValue(1);

      await expect(
        service.createCourtesy(
          { ticketTypeId: 'tipo', guestName: 'Ana' },
          OWNER,
        ),
      ).rejects.toMatchObject({ response: { error: 'EVENT_FULL' } });
    });

    it('cancela a cortesia e devolve o estoque', async () => {
      prisma.ticket.findFirst.mockResolvedValue({
        id: 'cortesia',
        status: 'CONFIRMED',
        ticketTypeId: 'tipo',
        ticketType: { event: { userId: OWNER } },
      });
      prisma.ticket.updateMany.mockResolvedValue({ count: 1 });

      await service.cancelCourtesy('cortesia', OWNER);

      expect(prisma.ticketType.update).toHaveBeenCalledWith({
        where: { id: 'tipo' },
        data: { quantity: { increment: 1 } },
      });
    });

    it('não cancela a cortesia de quem já entrou', async () => {
      prisma.ticket.findFirst.mockResolvedValue({
        id: 'cortesia',
        status: 'CONFIRMED',
        ticketTypeId: 'tipo',
        ticketType: { event: { userId: OWNER } },
      });
      prisma.ticket.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.cancelCourtesy('cortesia', OWNER),
      ).rejects.toMatchObject({ response: { error: 'COURTESY_USED' } });
      expect(prisma.ticketType.update).not.toHaveBeenCalled();
    });
  });
});
