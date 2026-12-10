import { Button } from '@/components/ui/button'
import api from '@/lib/api'
import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Props {
  eventId: string
  onRated?: () => void
}

// Aparece só para quem pode avaliar: participante que entrou no evento,
// até 24 h depois do encerramento e uma vez por evento (regras da API).
export function EventRating({ eventId, onRated }: Props) {
  const [canRate, setCanRate] = useState(false)
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    api
      .get<{ canRate: boolean }>(`/rating/can-rate/${eventId}`)
      .then((response) => {
        if (!ignore) setCanRate(response.data.canRate)
      })
      .catch(() => {
        if (!ignore) setCanRate(false)
      })

    return () => {
      ignore = true
    }
  }, [eventId])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (stars === 0) {
      setError('Escolha de 1 a 5 estrelas.')
      return
    }

    try {
      setSending(true)
      setError(null)
      await api.post('/rating', {
        eventId,
        stars,
        comment: comment.trim() || undefined,
      })
      setSent(true)
      onRated?.()
    } catch (err) {
      const apiError = err as { response?: { data?: { message?: string } } }
      setError(apiError.response?.data?.message ?? 'Não foi possível enviar a avaliação.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="mt-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5 text-sm text-emerald-300">
        Obrigado pela avaliação!
      </div>
    )
  }

  if (!canRate) return null

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 rounded-2xl border border-purple-500/20 bg-zinc-900/70 p-5"
    >
      <h2 className="text-lg font-semibold text-white">Como foi o evento?</h2>
      <p className="mt-1 text-sm text-white/50">Você participou e pode deixar sua avaliação.</p>

      <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Nota">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={stars === value}
            aria-label={`${value} ${value === 1 ? 'estrela' : 'estrelas'}`}
            onClick={() => setStars(value)}
            className="cursor-pointer p-1"
          >
            <Star
              className={`h-7 w-7 ${value <= stars ? 'fill-yellow-400 text-yellow-400' : 'text-white/30'}`}
            />
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={500}
        placeholder="Comentário (opcional)"
        className="mt-4 min-h-20 w-full rounded-lg border border-white/15 bg-black p-3 text-sm text-white placeholder:text-white/30"
      />

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

      <Button type="submit" variant="event" disabled={sending} className="mt-4 cursor-pointer">
        {sending ? 'Enviando...' : 'Enviar avaliação'}
      </Button>
    </form>
  )
}
