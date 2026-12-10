import { Injectable } from '@nestjs/common';
import {
  EntryStatus,
  EventStatus,
  Status_Ticket,
} from 'generated/prisma/client';
import {
  CannotRateException,
  EventNotFoundException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';
import { CreateRatingDto } from './dto/create-rating.dto';

@Injectable()
export class RatingService {
  constructor(private readonly prisma: PrismaService) {}

  async canRate(eventId: string, userId: string) {
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new EventNotFoundException();
    }

    if (event.status !== EventStatus.FINISHED) {
      return { canRate: false };
    }

    if (!event.finishedAt) {
      return { canRate: false };
    }

    const limit = new Date(event.finishedAt);
    limit.setHours(limit.getHours() + 24);

    if (new Date() > limit) {
      return { canRate: false };
    }

    const ticket = await this.prisma.ticket.findFirst({
      where: {
        userId,
        status: Status_Ticket.CONFIRMED,
        entryStatus: EntryStatus.ENTERED,
        isCourtesy: false,
        ticketType: { eventId },
      },
    });

    if (!ticket) {
      return { canRate: false };
    }

    const rating = await this.prisma.rating.findFirst({
      where: {
        userId,
        eventId,
      },
    });

    if (rating) {
      return { canRate: false };
    }

    return {
      canRate: true,
    };
  }

  async findByEvent(eventId: string) {
    const ratings = await this.prisma.rating.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        stars: true,
        comment: true,
        createdAt: true,
        // De quem avaliou, só o nome e o avatar.
        user: { select: { name: true, avatar: true } },
      },
    });

    const average = ratings.length
      ? ratings.reduce((total, rating) => total + rating.stars, 0) /
        ratings.length
      : null;

    return { average, count: ratings.length, ratings };
  }

  async create(dto: CreateRatingDto, userId: string) {
    const canRate = await this.canRate(dto.eventId, userId);

    if (!canRate.canRate) {
      throw new CannotRateException();
    }

    // A nota do organizador (exibida nos cards) é a média das avaliações de
    // todos os eventos dele. Antes ela nunca era atualizada e ficava em 0.
    return this.prisma.$transaction(async (tx) => {
      const rating = await tx.rating.create({
        data: {
          eventId: dto.eventId,
          userId,
          stars: dto.stars,
          comment: dto.comment,
        },
        include: { event: { select: { userId: true } } },
      });

      const organizerId = rating.event.userId;
      const { _avg } = await tx.rating.aggregate({
        where: { event: { userId: organizerId } },
        _avg: { stars: true },
      });

      await tx.user.update({
        where: { id: organizerId },
        data: { rating: _avg.stars ?? 0 },
      });

      return rating;
    });
  }
}
