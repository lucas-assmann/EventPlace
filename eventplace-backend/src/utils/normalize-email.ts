import { Transform } from 'class-transformer';

// E-mail sem espaços e em minúsculas. Antes, "Ana@x.com" e "ana@x.com"
// viravam duas contas, e o login falhava se a pessoa mudasse uma letra.
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
