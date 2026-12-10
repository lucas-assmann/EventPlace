import { SectionTitle } from '@/components/section-title'
import { Mic2 } from 'lucide-react'

interface Artist {
  id: string
  name: string
  username: string
  avatar?: string | null
}

interface EventArtistsProps {
  artists: Artist[]
}

export function EventArtists({ artists }: EventArtistsProps) {
  if (!artists || artists.length === 0) return null

  return (
    <section>
      <SectionTitle icon={Mic2}>Line-up</SectionTitle>

      <ul className="flex flex-wrap gap-3">
        {artists.map(({ id, name, username, avatar }) => (
          <li
            key={id}
            className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface py-2 pr-4 pl-2"
          >
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 ring-1 ring-brand/30">
              {avatar ? (
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : (
                <span className="text-sm font-semibold text-brand-soft">{name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-white">{name}</span>
              <span className="truncate text-xs text-white/45">@{username}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
