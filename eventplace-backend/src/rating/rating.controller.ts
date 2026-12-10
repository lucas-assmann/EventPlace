import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { RatingService } from './rating.service';
import { CreateRatingDto } from './dto/create-rating.dto';
interface AuthRequest extends Request {
  user: JwtPayload;
}

interface JwtPayload {
  id: string;
}

@Controller('rating')
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @Get('can-rate/:eventId')
  canRate(@Param('eventId') eventId: string, @Req() request: AuthRequest) {
    return this.ratingService.canRate(eventId, request.user.id);
  }

  // As avaliações do evento, para a página dele. Antes elas eram gravadas
  // e nunca apareciam em lugar nenhum.
  @Get('event/:eventId')
  findByEvent(@Param('eventId') eventId: string) {
    return this.ratingService.findByEvent(eventId);
  }

  @Post()
  create(@Body() dto: CreateRatingDto, @Req() request: AuthRequest) {
    return this.ratingService.create(dto, request.user.id);
  }
}
