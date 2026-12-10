import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { CheckinTicketDto } from './dto/checkin-ticket.dto';
import { CreateCourtesyDto } from './dto/create-courtesy.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { TicketService } from './ticket.service';
import { EntryStatus, Status_Ticket } from 'generated/prisma/client';
interface AuthRequest extends Request {
  user: JwtPayload;
}

interface JwtPayload {
  id: string;
}

@Controller('ticket')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Post()
  create(
    @Body() createTicketDto: CreateTicketDto,
    @Req() request: AuthRequest,
  ) {
    const user = request.user;
    return this.ticketService.create(createTicketDto, user.id);
  }

  @Get('my')
  findAll(
    @Req() request: AuthRequest,
    @Query('q') q?: string,
    @Query('status') status?: Status_Ticket,
    @Query('entryStatus') entryStatus?: EntryStatus,
  ) {
    return this.ticketService.findAll(request.user.id, q, status, entryStatus);
  }

  @Get('qrcode/generate/:ticketId')
  generateQRCode(
    @Param('ticketId') ticketId: string,
    @Req() request: AuthRequest,
  ) {
    return this.ticketService.generateQRCode(ticketId, request.user.id);
  }

  @Get('payment/confirm')
  ConfirmPayment(@Query('code') code: string, @Req() request: AuthRequest) {
    const user = request.user;
    return this.ticketService.ConfirmPayment(code, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthRequest) {
    const user = request.user;

    return this.ticketService.findOne(id, user.id);
  }

  @Get()
  findByName(@Req() request: AuthRequest, @Query('name') name: string) {
    const user = request.user;

    return this.ticketService.findByName(name, user.id);
  }

  // A "prévia" só consulta o ingresso. Antes ela liberava a entrada sem
  // conferir pagamento nem uso anterior.
  @Post('checkin/preview')
  previewCheckin(@Body() body: CheckinTicketDto, @Req() request: AuthRequest) {
    return this.ticketService.getTicketByEntryCode(
      body.entryCode,
      request.user.id,
      body.eventId,
    );
  }

  @Post('checkin')
  checkin(@Body() body: CheckinTicketDto, @Req() request: AuthRequest) {
    return this.ticketService.checkin(
      body.entryCode,
      body.eventId,
      request.user.id,
    );
  }

  @Get('checkin/:code')
  getTicket(
    @Param('code') code: string,
    @Req() request: AuthRequest,
    @Query('eventId') eventId?: string,
  ) {
    return this.ticketService.getTicketByEntryCode(
      code,
      request.user.id,
      eventId,
    );
  }

  @Get('checkin/event/:eventId')
  findCheckins(@Param('eventId') eventId: string, @Req() request: AuthRequest) {
    return this.ticketService.findEventCheckins(eventId, request.user.id);
  }

  // Cortesias: só o organizador do evento cria, lista e cancela.
  @Post('courtesy')
  createCourtesy(@Body() body: CreateCourtesyDto, @Req() request: AuthRequest) {
    return this.ticketService.createCourtesy(body, request.user.id);
  }

  @Get('courtesy/event/:eventId')
  findCourtesies(
    @Param('eventId') eventId: string,
    @Req() request: AuthRequest,
  ) {
    return this.ticketService.findCourtesies(eventId, request.user.id);
  }

  @Delete('courtesy/:id')
  cancelCourtesy(@Param('id') id: string, @Req() request: AuthRequest) {
    return this.ticketService.cancelCourtesy(id, request.user.id);
  }
}
