import type { TicketTypeDTO } from '@/interface/ticket-interface'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Link, useNavigate } from 'react-router-dom'

// Situação do ingresso para quem comprou: válido, usado, aguardando
// pagamento ou cancelado. Antes, um ingresso usado aparecia como
// "Confirmado (já usado)".
function ticketState(status: string, entryStatus?: string) {
  if (status === 'CANCELLED') return { label: 'Cancelado', variant: 'destructive' as const }
  if (status === 'PENDING') return { label: 'Aguardando pagamento', variant: 'warning' as const }
  if (entryStatus === 'ENTERED') return { label: 'Usado', variant: 'finished' as const }
  return { label: 'Válido', variant: 'success' as const }
}

export function TicketCard({ id, ticketType, status, createdAt, entryCode, entryStatus }: TicketTypeDTO) {
  const navigate = useNavigate()
  const event = ticketType.event
  const when = new Date(event.date)
  const state = ticketState(status, entryStatus)
  const used = entryStatus === 'ENTERED' || status === 'CANCELLED'

  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:flex-row ${used ? 'opacity-70' : ''}`}>
      {/* Data em destaque, como no canhoto de um ingresso. */}
      <div className="flex items-center gap-3 border-b border-dashed border-white/12 bg-white/[0.03] px-5 py-3 sm:w-28 sm:flex-col sm:justify-center sm:gap-0 sm:border-r sm:border-b-0 sm:py-5 sm:text-center">
        <span className="text-3xl leading-none font-bold tabular-nums text-white">{when.getDate().toString().padStart(2, '0')}</span>
        <span className="text-sm font-medium text-brand-soft sm:mt-1">
          {when.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')} {when.getFullYear()}
        </span>
        <span className="text-sm text-white/55 tabular-nums sm:mt-0.5">
          {when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Badge variant={state.variant}>{state.label}</Badge>
          <h3 className="mt-2 truncate text-base font-semibold text-white">
            <Link to={`/event/${event.id}`} className="hover:text-brand-soft">{event.title}</Link>
          </h3>
          <p className="mt-0.5 text-sm text-white/55">
            {ticketType.name} · comprado em {new Date(createdAt).toLocaleDateString('pt-BR')}
          </p>
        </div>

        {status === 'CONFIRMED' && (
          <div className="shrink-0 sm:text-right">
            <p className="text-xs text-white/50">Código de entrada</p>
            <p className={`mt-1 font-mono text-lg font-semibold tracking-[0.12em] break-all ${used ? 'text-white/50 line-through' : 'text-white'}`}>
              {entryCode}
            </p>
          </div>
        )}

        {status === 'PENDING' && (
          <Button variant="brand" size="lg" className="shrink-0 cursor-pointer" onClick={() => navigate(`/payment/${id}`)}>
            Pagar agora
          </Button>
        )}
      </div>
    </article>
  )
}
