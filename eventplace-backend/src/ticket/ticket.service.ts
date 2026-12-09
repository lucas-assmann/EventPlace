import { BadRequestException, Injectable } from '@nestjs/common';
import {
  EnoughAgeException,
  EnoughTicket,
  EventClosedException,
  EventEndedException,
  EventFullException,
  EventNotOngoingException,
  InvalidEmailException,
  NotEventOwnerException,
  NotExistTicket,
  PaymentUnavailableException,
  TicketAlreadyCheckin,
  CourtesyUsedException,
  OwnerCannotBuyException,
  TicketExpiredException,
  TicketFromOtherEventException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';
import { EmailService } from 'src/utils/email';
import { generateEntryCode } from 'src/utils/entry-code.utils';
import { generateQRCode } from 'src/utils/qr.generator';
import { UserAge } from 'src/utils/user.age';
import {
  Appropriate_age,
  EntryStatus,
  EventStatus,
  Status_Ticket,
  User_age,
} from './../../generated/prisma/enums';
import { CreateCourtesyDto } from './dto/create-courtesy.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { releaseExpiredReservations, reservationCutoff } from './reservation';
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

    // O status muda pela mão do organizador; um evento que já terminou e
    // nunca foi iniciado continuava vendendo.
    if (userTicket.event.endAt < new Date()) {
      throw new EventEndedException();
    }

    if (userTicket.event.userId === userId) {
      throw new OwnerCannotBuyException();
    }

    if (userTicket.event.appropriate_age === Appropriate_age.ADULT) {
      const user = await this.prisma.user.findUnique({
        where: {
          id: userId,
        },
      });

      // A idade sai da data de nascimento, na hora da compra. A faixa
      // guardada no cadastro não muda quando a pessoa faz 18 anos.
      if (!user || new UserAge().getAge(user.birthDate) === User_age.MINOR) {
        throw new EnoughAgeException();
      }
    }

    // O estoque desce na mesma operação que confere se ainda há ingresso,
    // dentro de uma transação: duas compras ao mesmo tempo não vendem o
    // mesmo último ingresso.
    return this.prisma.$transaction(async (tx) => {
      await this.takeOneFromStock(
        tx,
        userTicket.id,
        userTicket.eventId,
        userTicket.event.max_person_quantity,
      );

      return tx.ticket.create({
        data: {
          ticketTypeId: createTicketDto.ticketTypeId,
          userId,
          entryCode: generateEntryCode(),
        },
      });
    });
  }

  // Tira um ingresso do estoque respeitando a lotação do evento. Roda dentro
  // da transação da compra ou da cortesia.
  private async takeOneFromStock(
    tx: Prisma.TransactionClient,
    ticketTypeId: string,
    eventId: string,
    maxPersonQuantity: number,
  ) {
    // Trava a linha do evento: vendas do mesmo evento passam uma de cada
    // vez, e a contagem da lotação não fica desatualizada.
    await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;

    const sold = await tx.ticket.count({
      where: {
        ticketType: { eventId },
        status: { not: 'CANCELLED' },
      },
    });

    if (sold >= maxPersonQuantity) {
      throw new EventFullException();
    }

    // O estoque desce na mesma operação que confere se ainda há ingresso.
    const reserved = await tx.ticketType.updateMany({
      where: { id: ticketTypeId, quantity: { gt: 0 } },
      data: { quantity: { decrement: 1 } },
    });

    if (reserved.count === 0) {
      throw new EnoughTicket();
    }
  }

  // Cortesia: o organizador separa um ingresso para um convidado. Ela já
  // nasce confirmada, sem pagamento, e desconta do estoque e da lotação.
  async createCourtesy(dto: CreateCourtesyDto, ownerId: string) {
    await releaseExpiredReservations(this.prisma);

    const ticketType = await this.prisma.ticketType.findUnique({
      where: { id: dto.ticketTypeId },
      include: { event: true },
    });

    if (!ticketType) {
      throw new NotExistTicket();
    }

    if (ticketType.event.userId !== ownerId) {
      throw new NotEventOwnerException();
    }

    if (
      ticketType.event.status !== EventStatus.WILL_HAPPEN &&
      ticketType.event.status !== EventStatus.ONGOING
    ) {
      throw new EventClosedException();
    }

    if (ticketType.event.endAt < new Date()) {
      throw new EventEndedException();
    }

    // O DTO aceita "  " (dois espaços); sem o trim, a cortesia ficava sem nome.
    const guestName = dto.guestName.trim();
    if (guestName.length < 2) {
      throw new BadRequestException('Informe o nome do convidado.');
    }

    return this.prisma.$transaction(async (tx) => {
      await this.takeOneFromStock(
        tx,
        ticketType.id,
        ticketType.eventId,
        ticketType.event.max_person_quantity,
      );

      return tx.ticket.create({
        data: {
          ticketTypeId: ticketType.id,
          userId: ownerId,
          entryCode: generateEntryCode(),
          status: 'CONFIRMED',
          isCourtesy: true,
          guestName,
        },
        include: { ticketType: true },
      });
    });
  }

  async findCourtesies(eventId: string, ownerId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotExistTicket();
    }

    if (event.userId !== ownerId) {
      throw new NotEventOwnerException();
    }

    return this.prisma.ticket.findMany({
      where: {
        isCourtesy: true,
        status: { not: 'CANCELLED' },
        ticketType: { eventId },
      },
      include: { ticketType: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Cancela a cortesia e devolve o ingresso ao estoque, enquanto o
  // convidado não entrou.
  async cancelCourtesy(ticketId: string, ownerId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, isCourtesy: true },
      include: { ticketType: { include: { event: true } } },
    });

    if (!ticket || ticket.status === 'CANCELLED') {
      throw new NotExistTicket();
    }

    if (ticket.ticketType.event.userId !== ownerId) {
      throw new NotEventOwnerException();
    }

    await this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          status: 'CONFIRMED',
          entryStatus: EntryStatus.NOT_ENTERED,
        },
        data: { status: 'CANCELLED' },
      });

      if (cancelled.count === 0) {
        throw new CourtesyUsedException();
      }

      await tx.ticketType.update({
        where: { id: ticket.ticketTypeId },
        data: { quantity: { increment: 1 } },
      });
    });

    return 'Cortesia cancelada.';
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

    const sent = await this.emailService.sendTicketEmail({
      email: userEmail.email,
      title: userEmail.name,
      ticketType: ticketEmailData.ticketType.name,
      eventName: ticketEmailData.ticketType.event.title,
      // Antes saía em inglês ("Sat Dec 19 2026").
      day: ticketEmailData.ticketType.event.date.toLocaleString('pt-BR', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }),
      price: ticketEmailData.ticketType.price.toNumber(),
      entryCode: ticketEmailData.entryCode,
    });

    return sent
      ? 'Pagamento confirmado. O ingresso foi enviado para o seu e-mail.'
      : 'Pagamento confirmado. O ingresso está em "Meus ingressos".';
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
      // Cortesias ficam na tela do organizador, não em "meus ingressos".
      isCourtesy: false,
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
      // Sem ordem, a lista mudava de posição a cada visita.
      orderBy: { createdAt: 'desc' },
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
        checkedInAt: new Date(),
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
      // Na cortesia, quem entra é o convidado, e não o organizador.
      buyerName: ticket.isCourtesy
        ? (ticket.guestName ?? 'Convidado')
        : ticket.user.name,
      buyerEmail: ticket.isCourtesy ? null : ticket.user.email,
      isCourtesy: ticket.isCourtesy,
      ticketName: ticket.ticketType.name,
      price: ticket.isCourtesy ? 0 : ticket.ticketType.price,
      purchaseDate: ticket.createdAt,
      entryStatus: ticket.entryStatus,
      checkedInAt: ticket.checkedInAt,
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
        // Na lista de entradas, só o nome e o e-mail de quem comprou.
        user: { select: { name: true, email: true } },

        ticketType: true,
      },

      // A última entrada primeiro; ingressos antigos, sem a hora, vão para
      // o fim.
      orderBy: [
        { checkedInAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });
  }
}
