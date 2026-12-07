import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import * as QRCode from 'qrcode';
import {
  NotExistTicket,
  PaymentUnavailableException,
} from 'src/errors/user.error';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class generateQRCode {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  // Só o dono do ingresso gera o QR, e só enquanto o pagamento está pendente.
  async generate(ticketId: string, userId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, userId },
    });

    if (!ticket) {
      throw new NotExistTicket();
    }

    if (ticket.status !== 'PENDING') {
      throw new PaymentUnavailableException();
    }

    const code = randomBytes(16).toString('hex');
    const frontendUrl =
      this.configService.getOrThrow<string>('API_FRONTEND_URL');
    const url = `${frontendUrl}/payment/confirm?code=${code}`;

    const qrcode = await QRCode.toDataURL(url, { width: 300 });
    await this.prisma.ticket.update({
      where: { id: ticketId },
      data: { paymentCode: code },
    });
    return qrcode;
  }
}
