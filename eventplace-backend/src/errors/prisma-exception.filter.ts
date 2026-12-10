import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from 'generated/prisma/client';
import { Response } from 'express';

// Erros conhecidos do banco que não são falha do servidor. Sem este filtro,
// um registro repetido (celular de outra conta, avaliação enviada duas
// vezes) respondia 500.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter
  extends BaseExceptionFilter
  implements ExceptionFilter
{
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception.code === 'P2002') {
      response.status(HttpStatus.CONFLICT).json({
        message: 'Já existe um registro com esses dados.',
        error: 'ALREADY_EXISTS',
      });
      return;
    }

    if (exception.code === 'P2025') {
      response.status(HttpStatus.NOT_FOUND).json({
        message: 'Registro não encontrado.',
        error: 'NOT_FOUND',
      });
      return;
    }

    super.catch(exception, host);
  }
}
