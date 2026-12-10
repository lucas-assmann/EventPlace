import { PrismaService } from 'src/prisma.service';
import { GetCep } from 'src/utils/get.cep.utils';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { EventService } from './event.service';

const OWNER = 'organizador';
const inTenDays = new Date(Date.now() + 10 * 86400000);
const inElevenDays = new Date(Date.now() + 11 * 86400000);

const savedEvent = {
  id: 'evento',
  userId: OWNER,
  title: 'Show',
  status: 'WILL_HAPPEN',
  date: inTenDays,
  endAt: inElevenDays,
  cep: '01310100',
  appropriate_age: 'EVERYONE',
  max_person_quantity: 100,
  localization: [{ number: '10', complement: null }],
  ticketType: [{ quantity: 30 }, { quantity: 10 }],
};

describe('EventService - edição', () => {
  let prisma: FakePrisma;
  let service: EventService;

  beforeEach(() => {
    prisma = fakePrisma();
    service = new EventService(
      prisma as unknown as PrismaService,
      {} as GetCep,
    );
    prisma.event.findUnique.mockResolvedValue(savedEvent);
    prisma.event.findUniqueOrThrow.mockResolvedValue(savedEvent);
  });

  it('responde 404 para evento inexistente', async () => {
    prisma.event.findUnique.mockResolvedValue(null);

    await expect(
      service.update('evento', { description: 'Nova' }, OWNER),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('responde 403 para quem não é o organizador', async () => {
    await expect(
      service.update('evento', { description: 'Nova' }, 'outra-pessoa'),
    ).rejects.toMatchObject({ status: 403 });
    expect(prisma.event.update).not.toHaveBeenCalled();
  });

  it('sem venda, a lotação pode mudar', async () => {
    prisma.ticket.count.mockResolvedValue(0);

    await service.update('evento', { max_person_quantity: 50 }, OWNER);

    expect(prisma.event.update).toHaveBeenCalled();
  });

  it.each([
    ['título', { title: 'Show novo' }],
    ['data', { date: new Date(Date.now() + 20 * 86400000) }],
    ['término', { endAt: new Date(Date.now() + 21 * 86400000) }],
    ['CEP', { cep: '20040020' }],
    ['número', { number: '99' }],
    ['complemento', { complement: 'Sala 9' }],
    ['classificação', { appropriate_age: 'ADULT' as const }],
    ['lotação', { max_person_quantity: 60 }],
  ])('com venda, %s fica travado', async (_campo, change) => {
    prisma.ticket.count.mockResolvedValue(1);

    await expect(service.update('evento', change, OWNER)).rejects.toMatchObject(
      { response: { error: 'EVENT_HAS_SALES' } },
    );
    expect(prisma.event.update).not.toHaveBeenCalled();
  });

  it('com venda, aceita o formulário inteiro com os mesmos valores e descrição nova', async () => {
    prisma.ticket.count.mockResolvedValue(1);

    await service.update(
      'evento',
      {
        title: 'Show',
        description: 'Descrição nova',
        date: new Date(inTenDays),
        endAt: new Date(inElevenDays),
        cep: '01310100',
        number: '10',
        complement: '',
        appropriate_age: 'EVERYONE',
        max_person_quantity: 100,
      },
      OWNER,
    );

    expect(prisma.event.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          description: 'Descrição nova',
        }) as unknown,
      }),
    );
  });

  it('com o evento em andamento, trava o título mesmo sem venda e aceita a descrição', async () => {
    const ongoing = { ...savedEvent, status: 'ONGOING' };
    prisma.event.findUnique.mockResolvedValue(ongoing);
    prisma.event.findUniqueOrThrow.mockResolvedValue(ongoing);
    prisma.ticket.count.mockResolvedValue(0);

    await expect(
      service.update('evento', { title: 'Show novo' }, OWNER),
    ).rejects.toMatchObject({ response: { error: 'EVENT_HAS_SALES' } });

    await service.update('evento', { description: 'Portões às 20h' }, OWNER);
    expect(prisma.event.update).toHaveBeenCalledTimes(1);
  });

  it('cortesias não contam como venda', async () => {
    prisma.ticket.count.mockResolvedValue(0);

    await service.update('evento', { max_person_quantity: 50 }, OWNER);

    expect(prisma.ticket.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ isCourtesy: false }) as unknown,
    });
  });

  it('recusa uma data nova no passado', async () => {
    prisma.ticket.count.mockResolvedValue(0);

    await expect(
      service.update('evento', { date: new Date('2020-01-01') }, OWNER),
    ).rejects.toMatchObject({ status: 422 });
  });

  it('reenviar a data de um evento já começado não é data no passado', async () => {
    const started = new Date(Date.now() - 3600000);
    prisma.event.findUniqueOrThrow.mockResolvedValue({
      ...savedEvent,
      date: started,
    });
    prisma.ticket.count.mockResolvedValue(0);

    await service.update(
      'evento',
      { date: new Date(started), description: 'Nova' },
      OWNER,
    );

    expect(prisma.event.update).toHaveBeenCalled();
  });

  it('a lotação não fica abaixo da soma dos ingressos (estoque + emitidos)', async () => {
    prisma.ticket.count.mockResolvedValue(0);

    await expect(
      service.update('evento', { max_person_quantity: 39 }, OWNER),
    ).rejects.toMatchObject({ response: { error: 'CAPACITY_EXCEEDED' } });

    await service.update('evento', { max_person_quantity: 40 }, OWNER);
    expect(prisma.event.update).toHaveBeenCalledTimes(1);
  });

  it('não troca para o título de outro evento', async () => {
    prisma.ticket.count.mockResolvedValue(0);
    prisma.event.findFirst.mockResolvedValue({ id: 'outro' });

    await expect(
      service.update('evento', { title: 'Show do vizinho' }, OWNER),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('não exclui evento com venda', async () => {
    prisma.ticket.count.mockResolvedValue(1);

    await expect(service.remove('evento', OWNER)).rejects.toMatchObject({
      response: { error: 'EVENT_DELETE_WITH_SALES' },
    });
    expect(prisma.event.delete).not.toHaveBeenCalled();
  });

  it('não inicia o evento antes de 2 horas do horário marcado', async () => {
    await expect(service.startEvent('evento', OWNER)).rejects.toMatchObject({
      response: { error: 'EVENT_TOO_EARLY' },
    });
    expect(prisma.event.update).not.toHaveBeenCalled();
  });

  it('inicia o evento dentro das 2 horas antes do horário', async () => {
    const soon = { ...savedEvent, date: new Date(Date.now() + 90 * 60000) };
    prisma.event.findUnique.mockResolvedValue(soon);

    await service.startEvent('evento', OWNER);
    expect(prisma.event.update).toHaveBeenCalledWith({
      where: { id: 'evento' },
      data: { status: 'ONGOING' },
    });
  });
});
