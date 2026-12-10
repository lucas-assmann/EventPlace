import { z } from 'zod'
import { hasEdgeSpaces, PASSWORD_EDGE_SPACE_MESSAGE } from '@/lib/credentials'

export const passwordSchema = z.object({
  // Espaços nas pontas do e-mail saem sozinhos.
  email: z.string().trim().pipe(z.email('E-mail inválido').max(255, 'O e-mail deve ter no máximo 255 caracteres')),
  password: z
    .string()
    .min(6, 'A senha deve ter no mínimo 6 caracteres')
    .max(50, 'A senha deve ter no máximo 50 caracteres')
    .refine((value) => !hasEdgeSpaces(value), PASSWORD_EDGE_SPACE_MESSAGE),
})

export type PasswordData = z.infer<typeof passwordSchema>