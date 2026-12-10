import type { EventDTO } from '@/interface/event-interface'
import { ArrowRight, Calendar, MapPin, Star, Ticket, User } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../ui/badge'
import { TypographyP } from '../ui/typography'
import { publicStatus } from '@/lib/event-status'

export function EventCard({ id, title, appropriate_age, localization, date, endAt, ticketType, banner, user, max_person_quantity, status: savedStatus }: EventDTO) {
  const status = publicStatus(savedStatus, endAt)
  // Um link de banner quebrado cai na mesma arte de quando não há banner.
  const [bannerFailed, setBannerFailed] = useState(false)


  const totalTickets = ticketType?.reduce(
    (acc, ticket) => acc + ticket.quantity,
    0
  ) ?? 0

  return (
    <Link to={`/event/${id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-white/7 bg-zinc-950 transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-500/40 cursor-pointer">
      {/* Antes havia uma segunda borda aqui, e o card ficava com moldura dupla. */}
      <div className="flex flex-1 flex-col">
        {banner && !bannerFailed ? (
          <img
            src={banner}
            alt={title}
            onError={() => setBannerFailed(true)}
            className="h-48 w-full object-cover"
          />
        ) : (
          <div className="flex h-48 w-full items-center justify-center bg-linear-to-br from-zinc-900 to-purple-950/50">
            <Ticket className="h-12 w-12 text-purple-400/30" />
          </div>
        )}

        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex gap-2">
            <Badge
              className="bg-purple-500/10 text-purple-400 border border-purple-500/20"
            >
              {appropriate_age === "ADULT" ? "18+" : "Livre"}
            </Badge>

            <Badge
              variant={
                status === "WILL_HAPPEN"
                  ? "willHappen"
                  : status === "ONGOING"
                    ? "ongoing"
                    : "finished"
              }
            >
              {status === "WILL_HAPPEN"
                ? "Em breve"
                : status === "ONGOING"
                  ? "Em andamento"
                  : "Encerrado"}
            </Badge>
          </div>

          <TypographyP className="font-bold text-white text-xl">{title}</TypographyP>

          <div className="flex items-center gap-1.5 text-xs text-white/40">
            <MapPin className="h-3 w-3" />
            {localization?.[0]
              ? `${localization[0].street}, ${localization[0].city}`
              : 'Local não informado'}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-white/35">
            <Calendar className="h-3 w-3" />
            {new Date(date).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-white/35">
            <Ticket className="h-3 w-3" />
            {max_person_quantity} capacidade máxima
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-white/35">
              <User className="h-3 w-3" />
              <TypographyP className="text-xs text-white/40">
                {user?.username ?? 'Usuário não informado'}
              </TypographyP>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-white/35">
              <TypographyP className="text-xs text-white/40">
                {Number(user?.rating ?? 0).toFixed(1)}
              </TypographyP>
              <Star className="h-4 w-4 text-yellow-400" />
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-white/6 pt-2">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-white/30">Ingressos</span>
              <span className="text-sm font-medium text-white">{totalTickets.toLocaleString('pt-BR')} disponíveis</span>
            </div>
            {/* O card inteiro já é um link; o "botão" é só visual, para não aninhar <a>. */}
            <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-purple-500/40 bg-purple-500/10 px-3 text-xs font-medium text-purple-400 transition-colors group-hover:bg-purple-500/25 group-hover:text-purple-300">
              <ArrowRight className="h-3 w-3" />
              Acessar
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}