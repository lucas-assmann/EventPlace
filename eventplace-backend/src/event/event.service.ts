import { releaseExpiredReservations } from 'src/ticket/reservation';
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  DateInvalidException,
  CapacityExceededException,
  EventHasSalesException,
  EventAlreadyExistsException,
  EventNotFoundException,
  NotEventOwnerException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';
import { GetCep } from 'src/utils/get.cep.utils';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { Appropriate_age, EventStatus, Prisma } from 'generated/prisma/client';

@Injectable()
export class EventService {
  constructor(
    private prisma: PrismaService,
    private getCep: GetCep,
  ) {}

  // Busca o evento e confere o organizador: 404 se não existe, 403 se é
  // de outra pessoa.
  private async findOwnedEvent(id: string, userId: string) {
    const event = await this.prisma.event.findUnique({ where: { id } });

    if (!event) {
      throw new EventNotFoundException();
    }

    if (event.userId !== userId) {
      throw new NotEventOwnerException();
    }

    return event;
  }

  async create(createEventDto: CreateEventDto, userId: string) {
    const response = await this.getCep.getCep(createEventDto.cep);

    const eventExist = await this.prisma.event.findFirst({
      where: { title: createEventDto.title },
    });

    if (eventExist) {
      throw new EventAlreadyExistsException();
    }

    // A soma dos ingressos de todos os tipos não pode passar da lotação.
    const totalTickets = createEventDto.ticketType.reduce(
      (total, type) => total + type.quantity,
      0,
    );
    if (totalTickets > createEventDto.max_person_quantity) {
      throw new CapacityExceededException();
    }

    // O ValidationPipe não transforma o corpo (transform: false), então as
    // datas chegam como texto e precisam virar Date antes da comparação.
    const startDate = new Date(createEventDto.date);
    const endDate = new Date(createEventDto.endAt);
    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      startDate < new Date() ||
      endDate < new Date() ||
      startDate > endDate
    ) {
      throw new DateInvalidException();
    }

    await this.prisma.event.create({
      data: {
        title: createEventDto.title,
        description: createEventDto.description,
        banner: createEventDto.banner,
        date: createEventDto.date,
        appropriate_age: createEventDto.appropriate_age,
        max_person_quantity: createEventDto.max_person_quantity,
        cep: createEventDto.cep,
        endAt: createEventDto.endAt,
        cellphone: createEventDto.cellphone,
        localization: {
          create: {
            state: response.estado,
            city: response.localidade,
            street: response.logradouro,
            number: createEventDto.number,
            complement: createEventDto.complement || null,
            neighborhood: response.bairro,
          },
        },
        userId,
        ticketType: {
          createMany: {
            data: createEventDto.ticketType,
          },
        },
        artists: createEventDto.artistIds
          ? {
              create: createEventDto.artistIds.map((artistId) => ({
                artist: { connect: { id: artistId } },
              })),
            }
          : undefined,
      },
    });
    return 'evento criado com sucesso!';
  }

  async findAll(
    q?: string,
    status?: EventStatus,
    age?: Appropriate_age,
    sort?: string,
  ) {
    const where: Prisma.EventWhereInput = {};

    if (q) {
      where.title = {
        contains: q,
        mode: 'insensitive',
      };
    }

    if (status) {
      where.status = status;
    }

    if (age) {
      where.appropriate_age = age;
    }

    return this.prisma.event.findMany({
      where,
      orderBy: sort === 'NAME' ? { title: 'asc' } : { date: 'asc' },

      include: {
        localization: true,
        ticketType: true,
        user: true,
      },
    });
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: {
        id,
      },
      include: {
        user: true,
        localization: true,
        ticketType: true,
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });

    if (!event) {
      throw new EventNotFoundException();
    }

    // A tela de edição precisa saber se o evento já vendeu, para travar
    // os campos que não podem mais mudar.
    const hasSales = (await this.countSold(id)) > 0;

    return { ...event, hasSales };
  }

  // Ingressos que contam como venda: pagos ou com a reserva ainda valendo.
  // Cortesias não são venda e não travam a edição.
  private async countSold(eventId: string) {
    await releaseExpiredReservations(this.prisma);
    return this.prisma.ticket.count({
      where: {
        ticketType: { eventId },
        status: { not: 'CANCELLED' },
        isCourtesy: false,
      },
    });
  }

  async update(id: string, updateEventDto: UpdateEventDto, userId: string) {
    await this.findOwnedEvent(id, userId);
    const current = await this.prisma.event.findUniqueOrThrow({
      where: { id },
      include: { localization: true },
    });

    const { artistIds, cep, number, complement, ...eventData } = updateEventDto;

    // Depois da primeira venda (paga ou reservada), o que muda o que a
    // pessoa comprou fica travado: data, término, endereço, classificação
    // e lotação. Descrição, banner, telefone e título continuam livres.
    // Mandar o mesmo valor de antes não conta como mudança, porque a tela
    // de edição envia o formulário inteiro.
    if ((await this.countSold(id)) > 0) {
      const address = current.localization[0];
      const sameTime = (value: Date | string | undefined, saved: Date) =>
        value === undefined || new Date(value).getTime() === saved.getTime();
      const changes = [
        !sameTime(eventData.date, current.date),
        !sameTime(eventData.endAt, current.endAt),
        cep !== undefined && cep !== current.cep,
        number !== undefined && number !== address?.number,
        complement !== undefined &&
          (complement || null) !== (address?.complement ?? null),
        eventData.appropriate_age !== undefined &&
          eventData.appropriate_age !== current.appropriate_age,
        eventData.max_person_quantity !== undefined &&
          Number(eventData.max_person_quantity) !== current.max_person_quantity,
      ];

      if (changes.some(Boolean)) {
        throw new EventHasSalesException();
      }
    }

    // Só valida a data que mudou: reenviar a data de um evento já começado
    // não pode cair na regra de data no passado.
    const changedDate = (value: Date | string | undefined, saved: Date) => {
      if (!value) return undefined;
      const parsed = new Date(value);
      return parsed.getTime() === saved.getTime() ? undefined : parsed;
    };
    const newDate = changedDate(eventData.date, current.date);
    const newEndAt = changedDate(eventData.endAt, current.endAt);
    const date = newDate ?? current.date;
    const endAt = newEndAt ?? current.endAt;
    if (
      Number.isNaN(date.getTime()) ||
      Number.isNaN(endAt.getTime()) ||
      (newDate && newDate < new Date()) ||
      (newEndAt && newEndAt < new Date()) ||
      date > endAt
    ) {
      throw new DateInvalidException();
    }

    // CEP e número ficam no endereço do evento, não na tabela de eventos.
    let localization: Prisma.EventUpdateInput['localization'];
    if (cep) {
      const response = await this.getCep.getCep(cep);
      localization = {
        deleteMany: {},
        create: {
          state: response.estado,
          city: response.localidade,
          street: response.logradouro,
          number: number ?? current.localization[0]?.number ?? '',
          complement:
            complement !== undefined
              ? complement || null
              : (current.localization[0]?.complement ?? null),
          neighborhood: response.bairro,
        },
      };
    } else if (number || complement !== undefined) {
      localization = {
        updateMany: {
          where: {},
          data: {
            ...(number ? { number } : {}),
            ...(complement !== undefined
              ? { complement: complement || null }
              : {}),
          },
        },
      };
    }

    await this.prisma.event.update({
      where: { id },
      data: {
        ...eventData,
        cep,
        localization,
        artists: artistIds
          ? {
              deleteMany: {},
              create: artistIds.map((artistId) => ({
                artist: { connect: { id: artistId } },
              })),
            }
          : undefined,
      },
    });
    return `Evento atualizado com sucesso!`;
  }

  async remove(id: string, userId: string) {
    await this.findOwnedEvent(id, userId);

    await this.prisma.event.delete({
      where: { id },
    });

    return `Evento excluído com sucesso!`;
  }

  async addArtist(eventId: string, artistId: string, userId: string) {
    await this.findOwnedEvent(eventId, userId);

    await this.prisma.eventArtist.create({
      data: { eventId, userId: artistId },
    });

    return 'Artista adicionado ao evento com sucesso!';
  }

  async removeArtist(eventId: string, artistId: string, userId: string) {
    await this.findOwnedEvent(eventId, userId);

    await this.prisma.eventArtist.delete({
      where: {
        eventId_userId: { eventId, userId: artistId },
      },
    });

    return 'Artista removido do evento com sucesso!';
  }

  async startEvent(id: string, userId: string) {
    const event = await this.findOwnedEvent(id, userId);

    if (event.status !== 'WILL_HAPPEN') {
      throw new BadRequestException('O evento não pode ser iniciado.');
    }

    const updatedEvent = await this.prisma.event.update({
      where: { id },
      data: {
        status: 'ONGOING',
      },
    });

    return updatedEvent;
  }

  async finishEvent(id: string, userId: string) {
    const event = await this.findOwnedEvent(id, userId);

    if (event.status !== 'ONGOING') {
      throw new BadRequestException('O evento não está em andamento.');
    }

    const updatedEvent = await this.prisma.event.update({
      where: {
        id,
      },
      data: {
        status: 'FINISHED',
        finishedAt: new Date(),
      },
    });

    return updatedEvent;
  }

  async buscar(termo?: string) {
    if (!termo) {
      return this.prisma.event.findMany({
        orderBy: { date: 'asc' },
      });
    }

    return this.prisma.event.findMany({
      where: {
        OR: [
          { title: { contains: termo, mode: 'insensitive' } },
          { description: { contains: termo, mode: 'insensitive' } },
          { cep: { contains: termo, mode: 'insensitive' } },
          { artist: { contains: termo, mode: 'insensitive' } },
        ],
      },
      orderBy: { date: 'asc' },
    });
  }

  async findMyEvents(userId: string) {
    const events = await this.prisma.event.findMany({
      where: {
        userId,
      },
      include: {
        user: true,
        localization: true,
        ticketType: {
          include: {
            _count: {
              select: {
                tickets: {
                  where: {
                    entryStatus: 'ENTERED',
                  },
                },
              },
            },
          },
        },
      },
    });

    const priority = {
      ONGOING: 0,
      WILL_HAPPEN: 1,
      FINISHED: 2,
    };

    return events
      .map((event) => ({
        ...event,
        totalCheckins: event.ticketType.reduce(
          (total, ticketType) => total + ticketType._count.tickets,
          0,
        ),
      }))
      .sort((a, b) => {
        const statusDiff = priority[a.status] - priority[b.status];

        if (statusDiff !== 0) {
          return statusDiff;
        }

        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });
  }
}
