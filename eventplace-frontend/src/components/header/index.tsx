import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { UserDTO } from '@/interface/user-interface'
import api from '@/lib/api'
import { CalendarDays, MapPin, Menu, PlusCircle, Search, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { DropdownAvatar } from '../dropdown-avatar'
import { Logo } from '../logo'

export function Header() {
  const { pathname } = useLocation()
  const [userData, setUserData] = useState<UserDTO | null>(null);
  const [busca, setBusca] = useState('');

  const navigate = useNavigate();

  const confirmedTickets = userData?.tickets?.filter(
    ({ status }) => status === "CONFIRMED"
  );

  const ticketsCount = confirmedTickets ? confirmedTickets.length : 0;

  useEffect(() => {
    api.get<UserDTO>('/user')
      .then(response => setUserData(response.data))
      .catch(console.error)
  }, [])

  const initials = userData?.name
    ? userData.username
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
    : ''

  function handleBuscar(e: React.FormEvent) {
    e.preventDefault();
    if (busca.trim()) {
      navigate(`/eventos?q=${encodeURIComponent(busca.trim())}`);
    }
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 border-b border-line bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />

        <form onSubmit={handleBuscar} role="search" className="relative hidden max-w-md flex-1 lg:block">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar eventos, artistas..."
            aria-label="Buscar eventos"
            className="h-9 pl-9"
          />
        </form>

        <div className="flex items-center gap-4">
          <nav className="hidden items-center gap-1 lg:flex">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={pathname === '/new-event'
              ? 'bg-white/8 text-white hover:bg-white/10'
              : 'text-white/65 hover:bg-white/6 hover:text-white'
            }
          >
            <Link to="/new-event">
              <PlusCircle className="h-4 w-4" />
              Criar Evento
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="sm"
            className={pathname === '/eventos'
              ? 'bg-white/8 text-white hover:bg-white/10'
              : 'text-white/65 hover:bg-white/6 hover:text-white'
            }
          >
            <Link to="/eventos">
              <CalendarDays className="h-4 w-4" />
              Eventos
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="sm"
            className={pathname === '/local'
              ? 'bg-white/8 text-white hover:bg-white/10'
              : 'text-white/65 hover:bg-white/6 hover:text-white'
            }
          >
            <Link to="/local">
              <MapPin className="h-4 w-4" />
              Locais
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className={`ml-2 flex border-brand/40 bg-brand/10 text-brand-soft hover:bg-brand/20 hover:text-white ${pathname === '/ticket' ? 'bg-brand/20 text-white' : ''}`}
          >
            <Link to="/ticket">
              <Ticket className="h-4 w-4" />
              Ingressos
              {ticketsCount > 0 && (
                <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold tabular-nums text-white">
                  {ticketsCount}
                </span>
              )}
            </Link>
          </Button>

          <div className="mx-2 h-5 w-px bg-white/10" />
          </nav>

          <DropdownAvatar>
            <Avatar className="border-white/10 bg-white/5 cursor-pointer">
              {userData?.avatar ? (
                <AvatarImage
                  src={userData.avatar}
                  alt={userData.name}
                  className="object-cover"
                />
              ) : (
                <AvatarFallback className="bg-brand/15 text-sm font-semibold text-brand-soft ring-1 ring-brand/40">
                  {initials}
                </AvatarFallback>
              )}
            </Avatar>
          </DropdownAvatar>
          {/* No celular e no tablet, os links ficam neste menu. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="cursor-pointer text-white/60 lg:hidden" aria-label="Abrir menu">
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 border-line bg-surface text-white">
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/eventos')}>
                <Search className="h-4 w-4" />
                Buscar eventos
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/new-event')}>
                <PlusCircle className="h-4 w-4" />
                Criar evento
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/local')}>
                <MapPin className="h-4 w-4" />
                Locais
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/ticket')}>
                <Ticket className="h-4 w-4" />
                Ingressos{ticketsCount > 0 ? ` (${ticketsCount})` : ''}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}