import { PrismaService } from 'src/prisma.service';
import { fakePrisma, FakePrisma } from '../../test/fake-prisma';
import { RatingService } from './rating.service';

const finished = {
  id: 'evento',
  status: 'FINISHED',
  finishedAt: new Date(Date.now() - 3600000),
};

describe('RatingService', () => {
  let prisma: FakePrisma;
  let service: RatingService;

  beforeEach(() => {
    prisma = fakePrisma();
    service = new RatingService(prisma as unknown as PrismaService);
  });

  it('avalia quem entrou no evento encerrado há menos de 24 h', async () => {
    prisma.event.findUnique.mockResolvedValue(finished);
    prisma.ticket.findFirst.mockResolvedValue({ id: 'ingresso' });
    prisma.rating.findFirst.mockResolvedValue(null);

    await expect(service.canRate('evento', 'cliente')).resolves.toEqual({
      canRate: true,
    });
  });

  it('procura o ingresso do próprio evento, usado e que não é cortesia', async () => {
    prisma.event.findUnique.mockResolvedValue(finished);
    prisma.ticket.findFirst.mockResolvedValue(null);

    await expect(service.canRate('evento', 'cliente')).resolves.toEqual({
      canRate: false,
    });
    expect(prisma.ticket.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        userId: 'cliente',
        entryStatus: 'ENTERED',
        isCourtesy: false,
        ticketType: { eventId: 'evento' },
      }) as unknown,
    });
  });

  it('não avalia evento que ainda não terminou', async () => {
    prisma.event.findUnique.mockResolvedValue({
      ...finished,
      status: 'ONGOING',
    });

    await expect(service.canRate('evento', 'cliente')).resolves.toEqual({
      canRate: false,
    });
  });

  it('não avalia depois de 24 h do fim', async () => {
    prisma.event.findUnique.mockResolvedValue({
      ...finished,
      finishedAt: new Date(Date.now() - 25 * 3600000),
    });

    await expect(service.canRate('evento', 'cliente')).resolves.toEqual({
      canRate: false,
    });
  });

  it('não avalia duas vezes', async () => {
    prisma.event.findUnique.mockResolvedValue(finished);
    prisma.ticket.findFirst.mockResolvedValue({ id: 'ingresso' });
    prisma.rating.findFirst.mockResolvedValue({ id: 'avaliacao' });

    await expect(service.canRate('evento', 'cliente')).resolves.toEqual({
      canRate: false,
    });
  });

  it('a nota do organizador vira a média das avaliações dele', async () => {
    prisma.event.findUnique.mockResolvedValue(finished);
    prisma.ticket.findFirst.mockResolvedValue({ id: 'ingresso' });
    prisma.rating.findFirst.mockResolvedValue(null);
    prisma.rating.create.mockResolvedValue({
      id: 'avaliacao',
      event: { userId: 'organizador' },
    });
    prisma.rating.aggregate.mockResolvedValue({ _avg: { stars: 4.5 } });

    await service.create({ eventId: 'evento', stars: 5 }, 'cliente');

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'organizador' },
      data: { rating: 4.5 },
    });
  });

  it('recusa avaliar sem poder', async () => {
    prisma.event.findUnique.mockResolvedValue({
      ...finished,
      status: 'ONGOING',
    });

    await expect(
      service.create({ eventId: 'evento', stars: 5 }, 'cliente'),
    ).rejects.toBeDefined();
    expect(prisma.rating.create).not.toHaveBeenCalled();
  });
});
