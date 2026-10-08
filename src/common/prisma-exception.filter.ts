import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const errors: Record<string, [number, string]> = {
      P2002: [409, 'Já existe um registro com esses campos únicos.'],
      P2003: [
        409,
        'Relacionamento inválido ou registro utilizado por outro cadastro.',
      ],
      P2025: [404, 'Registro não encontrado.'],
      P2000: [400, 'Um dos valores excede o tamanho permitido.'],
      P2004: [400, 'Os dados violam uma regra do banco de dados.'],
    };
    const [statusCode, message] = errors[exception.code] ?? [
      500,
      'Não foi possível realizar a operação no banco de dados.',
    ];
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(statusCode)
      .json({ statusCode, message });
  }
}
