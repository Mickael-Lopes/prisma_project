import { applyDecorators, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

export const AdminOnly = () => applyDecorators(
  SetMetadata('adminOnly', true),
  ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado. Faça login e informe o access_token em Authorize.' }),
  ApiForbiddenResponse({ description: 'Acesso exclusivo de ADMIN. Usuários USER não podem executar esta operação.' }),
);

@Injectable()
export class AdminGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) { super(); }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.reflector.getAllAndOverride<boolean>('adminOnly', [context.getHandler(), context.getClass()])) return true;
    await super.canActivate(context);
    const request = context.switchToHttp().getRequest<{ user: { profile: string } }>();
    if (request.user.profile !== 'ADMIN') throw new ForbiddenException('Somente administradores podem gerenciar a plataforma.');
    return true;
  }
}
