import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// "R$ 30,00". Grátis quando o preço é zero.
export function formatPrice(value: number) {
  if (Number(value) === 0) return 'Grátis'
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
