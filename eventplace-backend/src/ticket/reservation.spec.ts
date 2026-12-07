import { PrismaService } from 'src/prisma.service';
import { fakePrisma } from '../../test/fake-prisma';
import {
  isReservationExpired,
  releaseExpiredReservations,
  reservationExpiresAt,
} from './reservation';

describe('reserva de 10 minutos', () => {
  const createdAt = new Date('2026-12-07T12:00:00Z');

  it('vence 10 minutos depois da compra', () => {
    expect(reservationExpiresAt(createdAt).toISOString()).toBe(
      '2026-12-07T12:10:00.000Z',
    );
  });

  it('ainda vale aos 9 minutos e vence aos 10', () => {
    expect(
      isReservationExpired(createdAt, new Date('2026-12-07T12:09:59Z')),
    ).toBe(false);
    expect(
      isReservationExpired(createdAt, new Date('2026-12-07T12:10:00Z')),
    ).toBe(true);
  });

  it('cancela a reserva vencida e devolve o ingresso ao estoque', async () => {
    const prisma = fakePrisma();
    prisma.ticket.findMany.mockResolvedValue([
      { id: 't1', ticketTypeId: 'tipo' },
    ]);
    prisma.ticket.updateMany.mockResolvedValue({ count: 1 });

    const released = await releaseExpiredReservations(
      prisma as unknown as PrismaService,
    );

    expect(released).toBe(1);
    expect(prisma.ticket.updateMany).toHaveBeenCalledWith({
      where: { id: 't1', status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
    expect(prisma.ticketType.update).toHaveBeenCalledWith({
      where: { id: 'tipo' },
      data: { quantity: { increment: 1 } },
    });
  });

  it('não devolve o estoque duas vezes se outra limpeza chegou antes', async () => {
    const prisma = fakePrisma();
    prisma.ticket.findMany.mockResolvedValue([
      { id: 't1', ticketTypeId: 'tipo' },
    ]);
    prisma.ticket.updateMany.mockResolvedValue({ count: 0 });

    const released = await releaseExpiredReservations(
      prisma as unknown as PrismaService,
    );

    expect(released).toBe(0);
    expect(prisma.ticketType.update).not.toHaveBeenCalled();
  });
});
