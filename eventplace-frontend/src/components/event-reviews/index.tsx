import api from '@/lib/api'
import { SectionTitle } from '@/components/section-title'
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
    <section>
      <SectionTitle
        icon={MessageSquare}
        aside={
          <span className="flex items-center gap-1.5 tabular-nums">
            <Star aria-hidden className="size-4 fill-yellow-400 text-yellow-400" />
            <span className="font-medium text-white">{data.average?.toFixed(1).replace('.', ',')}</span>
            <span>({data.count} {data.count === 1 ? 'avaliação' : 'avaliações'})</span>
          </span>
        }
      >
        Avaliações
      </SectionTitle>

      <ul className="flex flex-col gap-3">
        {data.ratings.map((review) => (
          <li key={review.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{review.user.name}</span>
              <Stars value={review.stars} />
            </div>
            {review.comment && <p className="mt-2 text-sm leading-6 text-white/70">{review.comment}</p>}
            <p className="mt-2 text-xs text-white/40">
              {new Date(review.createdAt).toLocaleDateString('pt-BR')}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
