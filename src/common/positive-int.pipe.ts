import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class PositiveIntPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (
      !/^\d+$/.test(value) ||
      !Number.isSafeInteger(id) ||
      id < 1 ||
      id > 2147483647
    ) {
      throw new BadRequestException(
        'O ID deve ser um inteiro positivo válido.',
      );
    }
    return id;
  }
}
