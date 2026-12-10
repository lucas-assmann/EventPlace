import type { EventDTO } from '@/interface/event-interface'

// O status muda pela mão do organizador. Para quem visita, um evento cujo
// término já passou aparece como encerrado, mesmo que ninguém o tenha
// finalizado; antes ele seguia "Em breve" e com a compra aberta.
export function publicStatus(status: EventDTO['status'], endAt?: string): EventDTO['status'] {
  if (status !== 'FINISHED' && endAt && new Date(endAt).getTime() < Date.now()) {
    return 'FINISHED'
  }
  return status
}
