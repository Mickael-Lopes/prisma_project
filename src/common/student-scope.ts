import { ForbiddenException } from '@nestjs/common';
import type { StudentRequest } from '../mobile/mobile.dto';
export function ownUserId(req: StudentRequest) {
  return req.user.profile === 'ADMIN' ? undefined : req.user.userId;
}
export function requireOwner(req: StudentRequest, userId: number) {
  if (req.user.profile !== 'ADMIN' && req.user.userId !== userId)
    throw new ForbiddenException('Este registro pertence a outra conta.');
}
