import { Matches } from 'class-validator';

// Recusa texto que começa ou termina com espaço (usado na senha). Espaço no
// meio continua valendo.
export function NoEdgeSpaces() {
  return Matches(/^(?!\s)[\s\S]*(?<!\s)$/, {
    message: 'A senha não pode começar nem terminar com espaço.',
  });
}
