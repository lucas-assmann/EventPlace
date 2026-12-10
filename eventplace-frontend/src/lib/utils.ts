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

// Estilo único dos campos que não usam o <Input> (textarea e select).
export const fieldClass =
  'w-full rounded-lg border border-line bg-surface-2 px-3 text-sm text-white outline-none transition-colors placeholder:text-white/35 hover:border-white/15 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50'

// "(11) 90000-9999" a partir dos dígitos; devolve o texto como veio se não
// tiver 10 ou 11 dígitos.
export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return value
}
