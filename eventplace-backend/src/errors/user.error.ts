import { HttpException, HttpStatus } from '@nestjs/common';

export class UserAlreadyExistsException extends HttpException {
  constructor() {
    super(
      {
        message: 'Usuário já existe',
        error: 'USER_ALREADY_EXISTS',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidUserCepException extends HttpException {
  constructor() {
    super(
      {
        message: 'CEP inválido',
        error: 'INVALID_CEP',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class UnauthorizedExceptionRoute extends HttpException {
  constructor() {
    super(
      {
        message: 'Não autorizado',
        error: 'UNAUTHORIZED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class UserNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'Email ou senha inválidos',
        error: 'USER_NOT_FOUND',
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class EventAlreadyExistsException extends HttpException {
  constructor() {
    super(
      {
        message: 'Evento já existe',
        error: 'EVENT_ALREADY_EXISTS',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class DateInvalidException extends HttpException {
  constructor() {
    super(
      {
        message: 'Data inválida',
        error: 'DATE_INVALID',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EnoughTicket extends HttpException {
  constructor() {
    super(
      {
        message: 'Nao há tickets suficientes',
        error: 'ENOUGH_TICKET',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class NotExistTicket extends HttpException {
  constructor() {
    super(
      {
        message: 'Ticket não encontrado',
        error: 'NOT_EXIST_TICKET',
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class EmailOrCodeInvalidException extends HttpException {
  constructor() {
    super(
      {
        message: 'Email ou Código inválidos',
        error: 'EMAIL_OR_CODE_INVALID',
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ActiveUserException extends HttpException {
  constructor() {
    super(
      {
        message: 'Usuário ativo',
        error: 'ACTIVE_USER',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class InvalidEmailException extends HttpException {
  constructor() {
    super(
      {
        message: 'Email inválido',
        error: 'INVALID_EMAIL',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EnoughAgeException extends HttpException {
  constructor() {
    super(
      {
        message: 'Idade insuficiente',
        error: 'ENOUGH_AGE',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class InvalidPasswordException extends HttpException {
  constructor() {
    super(
      {
        message: 'Senha inválida',
        error: 'INVALID_PASSWORD',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class NeededValidationException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Confirme seu email: enviamos um link novo para a sua caixa de entrada.',
        error: 'NEEDED_VALIDATION',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class TicketAlreadyCheckin extends HttpException {
  constructor() {
    super(
      {
        message: 'Ticket já verificado',
        error: 'TICKET_ALREADY_CHECKIN',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class PaymentUnavailableException extends HttpException {
  constructor() {
    super(
      {
        message: 'Pagamento indisponível',
        error: 'PAYMENT_UNAVAILABLE',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class CannotRateException extends HttpException {
  constructor() {
    super(
      {
        message: 'Não é possível avaliar este evento',
        error: 'CANNOT_RATE',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'Evento não encontrado',
        error: 'EVENT_NOT_FOUND',
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class NotEventOwnerException extends HttpException {
  constructor() {
    super(
      {
        message: 'Você não é o organizador deste evento.',
        error: 'NOT_EVENT_OWNER',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class CapacityExceededException extends HttpException {
  constructor() {
    super(
      {
        message: 'A soma dos ingressos passa da lotação do evento.',
        error: 'CAPACITY_EXCEEDED',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventFullException extends HttpException {
  constructor() {
    super(
      {
        message: 'O evento atingiu a lotação máxima.',
        error: 'EVENT_FULL',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class TicketFromOtherEventException extends HttpException {
  constructor() {
    super(
      {
        message: 'Este ingresso é de outro evento.',
        error: 'TICKET_FROM_OTHER_EVENT',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventNotOngoingException extends HttpException {
  constructor() {
    super(
      {
        message: 'O check-in só funciona com o evento em andamento.',
        error: 'EVENT_NOT_ONGOING',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventClosedException extends HttpException {
  constructor() {
    super(
      {
        message: 'As vendas deste evento foram encerradas.',
        error: 'EVENT_CLOSED',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class TicketExpiredException extends HttpException {
  constructor() {
    super(
      {
        message:
          'A reserva expirou: o pagamento não foi feito em 10 minutos. Compre o ingresso de novo.',
        error: 'TICKET_EXPIRED',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventHasSalesException extends HttpException {
  constructor() {
    super(
      {
        message:
          'O evento já começou ou tem ingressos vendidos: título, data, término, endereço, classificação e lotação não podem mais mudar.',
        error: 'EVENT_HAS_SALES',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class OwnerCannotBuyException extends HttpException {
  constructor() {
    super(
      {
        message:
          'O organizador não compra ingresso do próprio evento. Use as cortesias.',
        error: 'OWNER_CANNOT_BUY',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class CourtesyUsedException extends HttpException {
  constructor() {
    super(
      {
        message:
          'O convidado já entrou no evento: a cortesia não pode mais ser cancelada.',
        error: 'COURTESY_USED',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventDeleteWithSalesException extends HttpException {
  constructor() {
    super(
      {
        message:
          'O evento já tem ingressos vendidos e não pode ser excluído: quem comprou perderia o ingresso.',
        error: 'EVENT_DELETE_WITH_SALES',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class AccountWithActiveSalesException extends HttpException {
  constructor() {
    super(
      {
        message:
          'A conta organiza eventos com ingressos vendidos que ainda não terminaram. Finalize esses eventos antes de excluir a conta.',
        error: 'ACCOUNT_WITH_ACTIVE_SALES',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class EventEndedException extends HttpException {
  constructor() {
    super(
      {
        message: 'O evento já terminou: as vendas estão fechadas.',
        error: 'EVENT_ENDED',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}

export class DemoAccountLockedException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Esta é uma conta de demonstração: senha, e-mail e exclusão estão bloqueados. Crie a sua conta para testar essas opções.',
        error: 'DEMO_ACCOUNT_LOCKED',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class EventTooEarlyException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Ainda é cedo: o evento só pode ser iniciado a partir de 2 horas antes do horário marcado.',
        error: 'EVENT_TOO_EARLY',
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
