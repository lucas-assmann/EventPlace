import { EventTags } from '@/components/event-tags'
import { MetaItem } from '@/components/meta-item'
import { CalendarDays, MapPin, Phone, UserRound } from 'lucide-react'

interface EventHeaderProps {
  title: string
  category?: string
  date: string
  endAt?: string
  location: string
  cellphone: string
  status: 'WILL_HAPPEN' | 'ONGOING' | 'FINISHED'
  author: { name: string; avatar?: string }
}

// "sáb., 7 de dezembro de 2026 · 21:00" (início) e o término, se houver.
function formatWhen(date: string, endAt?: string) {
  const start = new Date(date)
  const day = start.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
  const time = start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (!endAt) return `${day}, ${time}`
  const end = new Date(endAt)
  const sameDay = end.toDateString() === start.toDateString()
  const endText = sameDay
    ? end.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : end.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
  return `${day}, ${time} até ${endText}`
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return value
}

export function EventHeader({ title, category, date, endAt, location, cellphone, author, status }: EventHeaderProps) {
  return (
    <header>
      <EventTags status={status} age={category} />

      <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-balance text-white sm:text-4xl">
        {title}
      </h1>

      <div className="mt-6 grid gap-3">
        <MetaItem icon={CalendarDays}>
          <span className="first-letter:uppercase">{formatWhen(date, endAt)}</span>
        </MetaItem>
        <MetaItem icon={MapPin}>{location}</MetaItem>
        <MetaItem icon={UserRound}>
          Organizado por <span className="font-medium text-white">{author.name}</span>
        </MetaItem>
        {cellphone && (
          <MetaItem icon={Phone}>
            <a href={`tel:${cellphone.replace(/\D/g, '')}`} className="tabular-nums hover:text-white">
              {formatPhone(cellphone)}
            </a>
          </MetaItem>
        )}
      </div>
    </header>
  )
}
