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
import { SectionTitle } from '@/components/section-title'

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

  if (!event) return <EventSkeleton />

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-20 sm:px-6 lg:px-8">
        {event.banner && !bannerFailed ? (
          <img
            src={event.banner}
            alt=""
            onError={() => setBannerFailed(true)}
            className="aspect-[16/9] w-full rounded-2xl object-cover sm:aspect-[21/9] lg:max-h-96"
          />
        ) : (
          <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl border border-line bg-linear-to-br from-surface to-brand/15 sm:aspect-[21/9] lg:max-h-96">
            <Ticket aria-hidden className="size-12 text-brand-soft/40" />
          </div>
        )}

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-10">
            <EventHeader
              title={event.title}
              date={event.date}
              endAt={event.endAt}
              location={event.localization?.[0] ? formatAddress(event.localization[0]) : 'Local não informado'}
              author={event.user ?? { name: 'Desconhecido' }}
              category={event.appropriate_age}
              cellphone={event.cellphone}
              status={status!}
            />

            <EventArtists
              artists={(event.artists ?? []).map(({ id, artist }) => ({
                id,
                name: artist.name,
                username: artist.username,
                avatar: artist.avatar,
              }))}
            />

            <section>
              <SectionTitle icon={Info}>Sobre o evento</SectionTitle>
              <p className="max-w-prose leading-7 whitespace-pre-line text-white/70">{event.description}</p>
            </section>

            <EventRating eventId={event.id} onRated={() => setReviewsKey((key) => key + 1)} />
            <EventReviews eventId={event.id} refreshKey={reviewsKey} />
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            {status === 'FINISHED' ? (
              <div className="rounded-2xl border border-line bg-surface p-6">
                <p className="font-semibold text-white">Vendas encerradas</p>
                <p className="mt-1 text-sm leading-6 text-white/55">Este evento já aconteceu.</p>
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
                  const response = await api.post('/ticket', {
                    ticketTypeId: ticket.id,
                  })

                  navigate(`/payment/${response.data.id}`)
                }}
              />
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
