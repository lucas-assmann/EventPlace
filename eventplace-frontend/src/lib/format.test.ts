import { describe, expect, it } from "vitest";
import { formatPhone, formatPrice } from "./utils";

describe("formatPrice", () => {
  it("mostra em reais e Grátis para zero", () => {
    expect(formatPrice(30)).toMatch(/R\$\s?30,00/);
    expect(formatPrice(0)).toBe("Grátis");
  });
});

describe("formatPhone", () => {
  it("formata celular e fixo", () => {
    expect(formatPhone("11900009999")).toBe("(11) 90000-9999");
    expect(formatPhone("1133334444")).toBe("(11) 3333-4444");
    expect(formatPhone("123")).toBe("123");
  });
});
