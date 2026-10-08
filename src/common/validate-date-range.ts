import { BadRequestException } from '@nestjs/common';

export function validateDateRange(start: Date, end?: Date | null) {
  if (end && end < start) {
    throw new BadRequestException(
      'A data final não pode ser anterior à data inicial.',
    );
  }
}
