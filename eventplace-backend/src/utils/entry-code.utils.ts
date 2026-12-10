import { randomBytes } from 'crypto';

// Gera um código novo a cada chamada: 12 caracteres hexadecimais.
export function generateEntryCode(): string {
  return randomBytes(6).toString('hex').toUpperCase();
}
