import { BadRequestException } from '@nestjs/common';
import { ProgressStatus } from '../generated/prisma/enums';

export function progressData<
  T extends { status?: ProgressStatus; completedAt?: Date | null },
>(data: T) {
  const status = data.status ?? ProgressStatus.IN_PROGRESS;
  if (status === ProgressStatus.IN_PROGRESS && data.completedAt) {
    throw new BadRequestException(
      'Uma aula em andamento não pode ter data de conclusão.',
    );
  }
  return {
    ...data,
    status,
    completedAt:
      status === ProgressStatus.COMPLETED
        ? (data.completedAt ?? new Date())
        : null,
  };
}
