import type { EventDTO } from '@/interface/event-interface'
import { CalendarDays, MapPin, Star, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EventTags } from '@/components/event-tags'
import { publicStatus } from '@/lib/event-status'
import { formatPrice } from '@/lib/utils'

// "sáb., 17 de dez. · 17:00"
function formatCardDate(date: string) {
  const d = new Date(date)
  const day = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${day} · ${time}`
}

export function EventCard({ id, title, appropriate_age, localization, date, endAt, ticketType, banner, user, status: savedStatus }: EventDTO) {
  const status = publicStatus(savedStatus, endAt)
  // Um link de banner quebrado cai na mesma arte de quando não há banner.
  const [bannerFailed, setBannerFailed] = useState(false)

  const available = ticketType?.reduce((acc, ticket) => acc + ticket.quantity, 0) ?? 0
  const prices = (ticketType ?? []).map((ticket) => Number(ticket.price))
  const lowest = prices.length > 0 ? Math.min(...prices) : null
  const place = localization?.[0]
  const rating = Number(user?.rating ?? 0)

  return (
    <Link
      to={`/event/${id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {banner && !bannerFailed ? (
        <img
          src={banner}
          alt=""
          loading="lazy"
          onError={() => setBannerFailed(true)}
          className={`aspect-[16/9] w-full object-cover ${status === 'FINISHED' ? 'opacity-60 grayscale' : ''}`}
        />
      ) : (
        <div className="flex aspect-[16/9] w-full items-center justify-center bg-linear-to-br from-surface-2 to-brand/15">
          <Ticket aria-hidden className="size-10 text-brand-soft/40" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <EventTags status={status} age={appropriate_age} />

        <h3 className="mt-3 line-clamp-2 text-lg leading-snug font-semibold tracking-tight text-white group-hover:text-brand-soft">
          {title}
        </h3>

        <div className="mt-3 mb-5 flex flex-col gap-1.5 text-sm text-white/65">
          <span className="flex items-center gap-2">
            <CalendarDays aria-hidden className="size-4 shrink-0 text-brand-soft" />
            <span className="first-letter:uppercase">{formatCardDate(date)}</span>
          </span>
          <span className="flex items-center gap-2">
            <MapPin aria-hidden className="size-4 shrink-0 text-brand-soft" />
            <span className="truncate">{place ? `${place.city}, ${place.state}` : 'Local não informado'}</span>
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <div className="min-w-0">
            {status === 'FINISHED' ? (
              <span className="text-sm text-white/50">Vendas encerradas</span>
            ) : available === 0 ? (
              <span className="text-sm font-medium text-red-300">Esgotado</span>
            ) : (
              <>
                <span className="block text-xs text-white/50">A partir de</span>
                <span className="text-base font-semibold tabular-nums text-white">
                  {lowest !== null ? formatPrice(lowest) : '—'}
                </span>
              </>
            )}
          </div>
          <div className="flex min-w-0 flex-col items-end text-right">
            <span className="max-w-full truncate text-xs text-white/50">{user?.name ?? user?.username ?? 'Organizador'}</span>
            <span className="flex items-center gap-1 text-xs text-white/70 tabular-nums">
              <Star aria-hidden className="size-3.5 fill-yellow-400 text-yellow-400" />
              {rating > 0 ? rating.toFixed(1).replace('.', ',') : 'Sem notas'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
