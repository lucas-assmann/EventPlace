import api from '@/lib/api'
import { MessageSquare, Star } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Review {
  id: string
  stars: number
  comment: string | null
  createdAt: string
  user: { name: string; avatar: string | null }
}

interface ReviewsResponse {
  average: number | null
  count: number
  ratings: Review[]
}

interface Props {
  eventId: string
  // Muda quando alguém acaba de avaliar, para a lista recarregar.
  refreshKey?: number
}

function Stars({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= value ? 'fill-yellow-400 text-yellow-400' : 'text-white/20'}`}
        />
      ))}
    </div>
  )
}

// Avaliações de quem foi ao evento. Antes elas eram gravadas, mas nenhuma
// tela as mostrava.
export function EventReviews({ eventId, refreshKey = 0 }: Props) {
  const [data, setData] = useState<ReviewsResponse | null>(null)

  useEffect(() => {
    let ignore = false
    api
      .get<ReviewsResponse>(`/rating/event/${eventId}`)
      .then((response) => {
        if (!ignore) setData(response.data)
      })
      .catch(() => {
        if (!ignore) setData(null)
      })
    return () => {
      ignore = true
    }
  }, [eventId, refreshKey])

  if (!data || data.count === 0) return null

  return (
    <section className="mt-10">
      <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold text-white">
        <MessageSquare className="h-4 w-4 text-purple-400" />
        <h2>Avaliações</h2>
        <span className="text-sm font-normal text-white/50">
          {data.average?.toFixed(1)} de 5 · {data.count} {data.count === 1 ? 'avaliação' : 'avaliações'}
        </span>
      </div>

      <ul className="flex flex-col gap-3">
        {data.ratings.map((review) => (
          <li key={review.id} className="rounded-2xl border border-white/7 bg-zinc-900 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{review.user.name}</span>
              <Stars value={review.stars} />
            </div>
            {review.comment && <p className="mt-2 text-sm leading-6 text-white/60">{review.comment}</p>}
            <p className="mt-2 text-xs text-white/30">
              {new Date(review.createdAt).toLocaleDateString('pt-BR')}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
