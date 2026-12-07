import { Injectable } from '@nestjs/common';
import {
  EnoughAgeException,
  EnoughTicket,
  EventClosedException,
  EventFullException,
  EventNotOngoingException,
  InvalidEmailException,
  NotEventOwnerException,
  NotExistTicket,
  PaymentUnavailableException,
  TicketAlreadyCheckin,
  TicketExpiredException,
  TicketFromOtherEventException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { generateEntryCode } from 'src/utils/entry-code.utils';
import { generateQRCode } from 'src/utils/qr.generator';
import {
  Appropriate_age,
  EntryStatus,
  EventStatus,
  Status_Ticket,
  User_age,
} from './../../generated/prisma/enums';
import { CreateTicketDto } from './dto/create-ticket.dto';
import {
  releaseExpiredReservations,
  reservationCutoff,
} from './reservation';
import { Prisma } from 'generated/prisma/client';

@Injectable()
export class TicketService {
  constructor(
    private prisma: PrismaService,
    private qr: generateQRCode,
    private emailService: EmailService,
  ) {}
  async create(createTicketDto: CreateTicketDto, userId: string) {
    // Reservas vencidas devolvem o estoque antes da conta de esgotado.
    await releaseExpiredReservations(this.prisma);

    const userTicket = await this.prisma.ticketType.findUnique({
      where: {
        id: createTicketDto.ticketTypeId,
      },
      include: {
        event: true,
      },
    });

    if (!userTicket) {
      throw new NotExistTicket();
    }

    if (
      userTicket.event.status !== EventStatus.WILL_HAPPEN &&
      userTicket.event.status !== EventStatus.ONGOING
    ) {
      throw new EventClosedException();
    }

    if (userTicket.event.appropriate_age === Appropriate_age.ADULT) {
      const user = await this.prisma.user.findUnique({
        where: {
          id: userId,
        },
      });

      if (user?.age === User_age.MINOR) {
        throw new EnoughAgeException();
      }
    }

    // O estoque desce na mesma operação que confere se ainda há ingresso,
    // dentro de uma transação: duas compras ao mesmo tempo não vendem o
    // mesmo último ingresso.
    return this.prisma.$transaction(async (tx) => {
      // Trava a linha do evento: compras do mesmo evento passam uma de
      // cada vez, e a contagem da lotação não fica desatualizada.
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${userTicket.eventId} FOR UPDATE`;

      const sold = await tx.ticket.count({
        where: {
          ticketType: { eventId: userTicket.eventId },
          status: { not: 'CANCELLED' },
        },
      });

      if (sold >= userTicket.event.max_person_quantity) {
        throw new EventFullException();
      }

      const reserved = await tx.ticketType.updateMany({
        where: {
          id: createTicketDto.ticketTypeId,
          quantity: { gt: 0 },
        },
        data: {
          quantity: {
            decrement: 1,
          },
        },
      });

      if (reserved.count === 0) {
        throw new EnoughTicket();
      }

      return tx.ticket.create({
        data: {
          ticketTypeId: createTicketDto.ticketTypeId,
          userId,
          entryCode: generateEntryCode(),
        },
      });
    });
  }

  async generateQRCode(ticketId: string, userId: string) {
    const qrcode = await this.qr.generate(ticketId, userId);

    return qrcode;
  }

  async ConfirmPayment(code: string, userId: string) {
    await releaseExpiredReservations(this.prisma);

    const ticket = await this.prisma.ticket.findFirst({
      where: {
        paymentCode: code,
        userId,
      },
    });

    if (ticket?.status === 'CANCELLED') {
      throw new TicketExpiredException();
    }

    if (ticket === null || ticket.status !== 'PENDING') {
      throw new NotExistTicket();
    }

    // Só confirma se o ingresso ainda está pendente e dentro do prazo, na
    // mesma operação: um pagamento no último segundo não passa da reserva.
    const confirmed = await this.prisma.ticket.updateMany({
      where: {
        id: ticket.id,
        status: 'PENDING',
        createdAt: { gt: reservationCutoff() },
      },
      data: {
        status: 'CONFIRMED',
      },
    });

    if (confirmed.count === 0) {
      throw new TicketExpiredException();
    }

    const userEmail = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    const ticketEmailData = await this.prisma.ticket.findUnique({
      where: {
        id: ticket.id,
      },
      include: {
        ticketType: { include: { event: { include: { user: true } } } },
      },
    });

    if (!userEmail || !ticketEmailData) {
      throw new InvalidEmailException();
    }

    await this.emailService.sendTicketEmail({
      email: userEmail.email,
      title: userEmail.name,
      ticketType: ticketEmailData.ticketType.name,
      eventName: ticketEmailData.ticketType.event.title,
      day: ticketEmailData.ticketType.event.date.toDateString(),
      price: ticketEmailData.ticketType.price.toNumber(),
      entryCode: ticketEmailData.entryCode,
    });

    return 'Pagamento confirmado. O ingresso foi enviado para o seu e-mail.';
  }

  async findAll(
    userId: string,
    q?: string,
    status?: Status_Ticket,
    entryStatus?: EntryStatus,
  ) {
    // A lista mostra a reserva vencida já como cancelada.
    await releaseExpiredReservations(this.prisma);

    const where: Prisma.TicketWhereInput = {
      userId,
    };

    if (status) {
      where.status = status;
    }

    if (entryStatus) {
      where.entryStatus = entryStatus;
    }

    if (q) {
      where.OR = [
        {
          ticketType: {
            name: {
              contains: q,
              mode: 'insensitive',
            },
          },
        },
        {
          ticketType: {
            event: {
              title: {
                contains: q,
                mode: 'insensitive',
              },
            },
          },
        },
      ];
    }

    const allUserTicket = await this.prisma.ticket.findMany({
      where,
      include: {
        ticketType: {
          include: {
            event: true,
          },
        },
      },
    });

    return allUserTicket;
  }

  async findOne(id: string, userId: string) {
    await releaseExpiredReservations(this.prisma);

    const ticket = await this.prisma.ticket.findUnique({
      where: {
        id,
        userId,
      },
    });

    if (ticket === null) {
      throw new NotExistTicket();
    }

    return ticket;
  }

  async findByName(name: string, userId: string) {
    const searchTicketTypeByUser = await this.prisma.ticket.findMany({
      where: {
        userId,
        ticketType: {
          name,
        },
      },
      include: {
        ticketType: true,
      },
    });
    return searchTicketTypeByUser;
  }

  // Busca o ingresso pelo código de entrada e confere se a pessoa logada é a
  // organizadora e, quando informado, se o ingresso é deste evento.
  private async findTicketForCheckin(
    entryCode: string,
    ownerId: string,
    eventId?: string,
  ) {
    const ticket = await this.prisma.ticket.findUnique({
      where: {
        entryCode: entryCode.trim().toUpperCase(),
      },
      include: {
        user: true,
        ticketType: {
          include: {
            event: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new NotExistTicket();
    }

    if (ticket.ticketType.event.userId !== ownerId) {
      throw new NotEventOwnerException();
    }

    if (eventId && ticket.ticketType.eventId !== eventId) {
      throw new TicketFromOtherEventException();
    }

    return ticket;
  }

  async checkin(entryCode: string, eventId: string, ownerId: string) {
    const ticket = await this.findTicketForCheckin(entryCode, ownerId, eventId);

    if (ticket.ticketType.event.status !== EventStatus.ONGOING) {
      throw new EventNotOngoingException();
    }

    if (ticket.status !== 'CONFIRMED') {
      throw new PaymentUnavailableException();
    }

    // A condição no próprio update evita duas entradas com o mesmo código
    // quando duas portarias leem o ingresso ao mesmo tempo.
    const { count } = await this.prisma.ticket.updateMany({
      where: {
        id: ticket.id,
        entryStatus: 'NOT_ENTERED',
      },
      data: {
        entryStatus: 'ENTERED',
      },
    });

    if (count === 0) {
      throw new TicketAlreadyCheckin();
    }

    return {
      message: 'Entrada liberada com sucesso.',
    };
  }

  // Só consulta: a entrada é liberada em `checkin`.
  async getTicketByEntryCode(
    entryCode: string,
    ownerId: string,
    eventId?: string,
  ) {
    const ticket = await this.findTicketForCheckin(entryCode, ownerId, eventId);

    return {
      id: ticket.id,
      buyerName: ticket.user.name,
      buyerEmail: ticket.user.email,
      ticketName: ticket.ticketType.name,
      price: ticket.ticketType.price,
      purchaseDate: ticket.createdAt,
      entryStatus: ticket.entryStatus,
      status: ticket.status,
    };
  }

  async findEventCheckins(eventId: string, ownerId: string) {
    return this.prisma.ticket.findMany({
      where: {
        entryStatus: 'ENTERED',

        ticketType: {
          eventId,

          event: {
            userId: ownerId,
          },
        },
      },

      include: {
        user: true,

        ticketType: true,
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
