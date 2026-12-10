import { EventArtists } from '@/components/event-artist'
import { EventHeader } from '@/components/event-header'
import { EventSkeleton } from '@/components/skeleton/event-skeleton.index'
import { TicketSelector } from '@/components/ticket-selector'
import type { EventDTO, Localization } from '@/interface/event-interface'
import api from '@/lib/api'
import { Info, Ticket } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { EventRating } from '@/components/event-rating'
import { CourtesyPanel } from '@/components/courtesy-panel'
import type { UserDTO } from '@/interface/user-interface'
import { publicStatus } from '@/lib/event-status'
import { EventReviews } from '@/components/event-reviews'

// Rua, número, complemento e cidade, pulando o que estiver vazio.
function formatAddress(local: Localization) {
  const street = [local.street, local.number].filter(Boolean).join(', ')
  return [street, local.complement, local.city].filter(Boolean).join(' - ')
}

export function EventPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [event, setEvent] = useState<EventDTO | null>(null)
  const [bannerFailed, setBannerFailed] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [reviewsKey, setReviewsKey] = useState(0)

  const loadEvent = useCallback(() => {
    api.get(`/event/${id}`).then(response => setEvent(response.data))
  }, [id])

  useEffect(() => {
    loadEvent()
  }, [loadEvent])

  // Quem é o usuário logado: o organizador vê as cortesias no lugar da compra.
  useEffect(() => {
    api.get<UserDTO>('/user').then(response => setUserId(response.data.id)).catch(console.error)
  }, [])

  const isOwner = event !== null && userId === event.userId
  const status = event ? publicStatus(event.status, event.endAt) : undefined

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">
        <EventSkeleton />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {event.banner && !bannerFailed ? (
        <img
          src={event.banner}
          alt={event.title}
          onError={() => setBannerFailed(true)}
          className="h-50 w-full object-cover"
        />
      ) : (
        <div className="flex h-55 w-full items-center justify-center bg-linear-to-br from-zinc-900 to-purple-950/50">
          <Ticket className="h-12 w-12 text-purple-400/30" />
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">

        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:justify-between">
          <div className="min-w-0">
            <EventHeader
              title={event.title}
              date={event.date}
              location={event.localization?.[0] ? formatAddress(event.localization[0]) : 'Local não informado'}
              author={event.user ?? { name: 'Desconhecido' }}
              category={event.appropriate_age}
              cellphone={event.cellphone}
              status={status!}
            />
            <div>
              <EventArtists
                artists={(event.artists ?? []).map(({ id, artist }) => ({
                  id,
                  name: artist.name,
                  username: artist.username,
                  avatar: artist.avatar,
                }))}
              />
              <div className="mt-10">
                <div className="mb-5 flex items-center gap-2 text-lg font-semibold text-white">
                  <Info className="h-4 w-4 text-purple-400" />
                  <h2>Sobre o evento</h2>
                </div>
                <p className="leading-7 text-white/60">{event.description}</p>
              </div>

              <EventRating eventId={event.id} onRated={() => setReviewsKey((key) => key + 1)} />
              <EventReviews eventId={event.id} refreshKey={reviewsKey} />
            </div>
          </div>

          <div className="w-full lg:w-110 lg:shrink-0">
            {status === "FINISHED" ? (
              <div className="rounded-2xl border border-white/10 bg-zinc-900 p-6 text-center text-white/60">
                Este evento já foi encerrado. As vendas estão fechadas.
              </div>
            ) : isOwner ? (
              <CourtesyPanel eventId={event.id} ticketTypes={event.ticketType} onStockChange={loadEvent} />
            ) : (
            <TicketSelector
              tickets={event.ticketType.map((t) => ({
                id: t.id,
                name: t.name,
                price: Number(t.price),
                available: t.quantity,
              }))}
              onBuy={async (ticket) => {
                const response = await api.post("/ticket", {
                  ticketTypeId: ticket.id,
                });

                navigate(`/payment/${response.data.id}`);
              }}
            />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}