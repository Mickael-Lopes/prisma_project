import { isISO8601 } from 'class-validator';

// Preserve invalid values so @IsDate rejects them instead of coercing them.
export function toIsoDate(value: unknown): unknown {
  return typeof value === 'string' &&
    isISO8601(value, { strict: true, strictSeparator: true })
    ? new Date(value)
    : value;
}
