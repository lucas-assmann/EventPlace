import { PrismaService } from 'src/prisma.service';

// Um ingresso pendente segura o estoque por este tempo. Passado o prazo
// sem pagamento, ele é cancelado e o ingresso volta a ficar à venda.
export const RESERVATION_MINUTES = 10;

const RESERVATION_MS = RESERVATION_MINUTES * 60 * 1000;

export function reservationExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + RESERVATION_MS);
}

export function reservationCutoff(now = new Date()): Date {
  return new Date(now.getTime() - RESERVATION_MS);
}

export function isReservationExpired(createdAt: Date, now = new Date()) {
  return createdAt.getTime() <= reservationCutoff(now).getTime();
}

// Cancela as reservas vencidas e devolve o estoque. Roda antes das
// operações que dependem do estoque ou do status do ingresso, então não
// precisa de tarefa em segundo plano. Cada ingresso só é cancelado se
// ainda estiver pendente, na mesma operação: duas limpezas ao mesmo tempo
// não devolvem o estoque duas vezes.
export async function releaseExpiredReservations(
  prisma: PrismaService,
  now = new Date(),
): Promise<number> {
  const expired = await prisma.ticket.findMany({
    where: { status: 'PENDING', createdAt: { lte: reservationCutoff(now) } },
    select: { id: true, ticketTypeId: true },
  });

  let released = 0;

  for (const ticket of expired) {
    const done = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.ticket.updateMany({
        where: { id: ticket.id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });

      if (cancelled.count === 0) return false;

      await tx.ticketType.update({
        where: { id: ticket.ticketTypeId },
        data: { quantity: { increment: 1 } },
      });
      return true;
    });

    if (done) released++;
  }

  return released;
}
