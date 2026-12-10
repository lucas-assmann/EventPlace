import { describe, expect, it } from "vitest";
import { editEventSchema, eventSchema } from "./event-schema";
import { locationSchema } from "./location-schema";
import { passwordSchema } from "./password-schema";

const validEvent = {
  title: "Festival de Verão",
  description: "Música ao vivo o dia todo",
  cellphone: "11999990000",
  date: "2027-01-10T18:00",
  endAt: "2027-01-10T23:00",
  appropriate_age: "EVERYONE",
  max_person_quantity: 100,
  cep: "01310100",
  number: "10",
  ticketType: [
    { name: "Pista", price: 50, quantity: 80 },
    { name: "VIP", price: 150, quantity: 20 },
  ],
};

// Mensagens de erro do zod por campo, para conferir onde o erro aparece.
function errorsOf(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]));
}

describe("formulário de novo evento", () => {
  it("aceita um evento válido", () => {
    expect(eventSchema.safeParse(validEvent).success).toBe(true);
  });

  it("aceita a classificação Livre (antes falhava sem aviso)", () => {
    expect(eventSchema.safeParse({ ...validEvent, appropriate_age: "EVERYONE" }).success).toBe(true);
    expect(eventSchema.safeParse({ ...validEvent, appropriate_age: "CHILD" }).success).toBe(false);
  });

  it("o término precisa ser depois do início", () => {
    const result = eventSchema.safeParse({ ...validEvent, endAt: "2027-01-10T17:00" });

    expect(errorsOf(result).endAt).toBe("O término precisa ser depois do início");
  });

  it("a soma dos ingressos não passa da lotação", () => {
    const result = eventSchema.safeParse({ ...validEvent, max_person_quantity: 90 });

    expect(errorsOf(result).max_person_quantity).toBe("A soma dos ingressos passa da capacidade máxima");
  });

  it("a soma igual à lotação é aceita", () => {
    expect(eventSchema.safeParse({ ...validEvent, max_person_quantity: 100 }).success).toBe(true);
  });

  it("exige ao menos um tipo de ingresso", () => {
    expect(eventSchema.safeParse({ ...validEvent, ticketType: [] }).success).toBe(false);
  });

  it("o complemento é opcional e tem até 60 caracteres", () => {
    expect(eventSchema.safeParse({ ...validEvent, complement: "Sala 3" }).success).toBe(true);
    expect(errorsOf(eventSchema.safeParse({ ...validEvent, complement: "x".repeat(61) })).complement).toBe(
      "Máximo de 60 caracteres",
    );
  });
});

describe("formulário de edição de evento", () => {
  // O formulário de edição não tem os tipos de ingresso.
  const editable = Object.fromEntries(
    Object.entries(validEvent).filter(([field]) => field !== "ticketType"),
  ) as Omit<typeof validEvent, "ticketType">;

  it("aceita os campos travados vazios (evento com venda)", () => {
    const result = editEventSchema.safeParse({
      title: editable.title,
      description: "Descrição nova",
      cellphone: editable.cellphone,
    });

    expect(result.success).toBe(true);
  });

  it("continua conferindo o término quando as datas vêm", () => {
    const result = editEventSchema.safeParse({ ...editable, endAt: "2027-01-10T17:00" });

    expect(errorsOf(result).endAt).toBe("O término precisa ser depois do início");
  });
});

describe("endereço do cadastro", () => {
  const address = {
    cep: "01310-100",
    country: "Brasil",
    state: "SP",
    street: "Avenida Paulista",
    number: "100",
  };

  it("o complemento é opcional", () => {
    expect(locationSchema.safeParse(address).success).toBe(true);
    expect(locationSchema.safeParse({ ...address, complement: "Apto 12" }).success).toBe(true);
  });

  it("o número é obrigatório", () => {
    expect(errorsOf(locationSchema.safeParse({ ...address, number: "" })).number).toBe("Número obrigatório");
  });
});

describe("senha do cadastro", () => {
  it("exige ao menos 6 caracteres", () => {
    const result = passwordSchema.safeParse({ email: "ana@example.com", password: "12345" });

    expect(errorsOf(result).password).toBe("A senha deve ter no mínimo 6 caracteres");
  });

  it("recusa e-mail inválido", () => {
    expect(passwordSchema.safeParse({ email: "ana", password: "senha-segura" }).success).toBe(false);
  });

  it("tira os espaços das pontas do e-mail", () => {
    const result = passwordSchema.safeParse({ email: "  ana@example.com ", password: "senha-segura" });
    expect(result.success && result.data.email).toBe("ana@example.com");
  });

  it("recusa senha com espaço no começo ou no fim", () => {
    for (const password of [" senha-segura", "senha-segura "]) {
      const result = passwordSchema.safeParse({ email: "ana@example.com", password });
      expect(errorsOf(result).password).toBe("A senha não pode começar nem terminar com espaço.");
    }
    expect(passwordSchema.safeParse({ email: "ana@example.com", password: "minha senha" }).success).toBe(true);
  });
});
