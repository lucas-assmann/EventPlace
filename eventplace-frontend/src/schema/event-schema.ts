import { z } from "zod";

export const ticketTypeSchema = z.object({
  name: z.string().min(1, "Nome obrigatório"),
  price: z.coerce.number().min(0, "Preço inválido"),
  quantity: z.coerce.number().min(1, "Quantidade mínima é 1"),
});

// Campos comuns à criação e à edição.
const eventFields = z.object({
  title: z.string().min(3).max(50),
  description: z.string().min(3).max(255),
  cellphone: z
    .string()
    .min(7, "Celular obrigatório")
    .max(15, "Celular inválido"),
  banner: z.string().optional(),
  date: z.string().min(1, "Data obrigatória"),
  appropriate_age: z.enum(["ADULT", "EVERYONE"], "Escolha a classificação"),
  max_person_quantity: z.coerce.number().min(1),
  cep: z.string().length(8, "CEP deve ter 8 dígitos"),
  number: z.string().min(1),
  complement: z.string().max(60, "Máximo de 60 caracteres").optional(),
  endAt: z.string().min(1, "Data de término obrigatória"),
  artistIds: z.array(z.string().uuid()).optional(),
});

const endAfterStart = (data: { date?: string; endAt?: string }) =>
  !data.date || !data.endAt || data.endAt > data.date;

export const eventSchema = eventFields
  .extend({
    ticketType: z
      .array(ticketTypeSchema)
      .min(1, "Adicione ao menos um tipo de ingresso"),
  })
  .refine(endAfterStart, {
    message: "O término precisa ser depois do início",
    path: ["endAt"],
  })
  .refine(
    (data) =>
      data.ticketType.reduce((total, type) => total + Number(type.quantity), 0) <=
      Number(data.max_person_quantity),
    {
      message: "A soma dos ingressos passa da capacidade máxima",
      path: ["max_person_quantity"],
    },
  );

export type EventFormData = z.input<typeof eventSchema>;

// Na edição, os campos travados depois da primeira venda chegam
// desabilitados e vazios; por isso o título, as datas e o endereço são
// opcionais aqui.
export const editEventSchema = eventFields
  .extend({
    title: z.string().min(3).max(50).optional(),
    date: z.string().optional(),
    endAt: z.string().optional(),
    cep: z.string().length(8, "CEP deve ter 8 dígitos").optional(),
    number: z.string().min(1).optional(),
    appropriate_age: z.enum(["ADULT", "EVERYONE"]).optional(),
    max_person_quantity: z.coerce.number().min(1).optional(),
  })
  .refine(endAfterStart, {
    message: "O término precisa ser depois do início",
    path: ["endAt"],
  });

export type EditEventFormData = z.input<typeof editEventSchema>;
