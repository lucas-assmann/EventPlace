import { ProfileSkeleton } from '@/components/skeleton/profile-skeleton.index';
import { Page } from '@/components/page';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { UserDTO } from '@/interface/user-interface';
import api from '@/lib/api';
import { formatPhone } from '@/lib/utils';
import { KeyRound, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function Profile() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<UserDTO | null>(null);

  useEffect(() => {
    api.get<UserDTO>('/user')
      .then(response => setUserData(response.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <ProfileSkeleton />
  if (!userData) return null

  // Iniciais do nome ("Cliente Demo" vira "CD").
  const initials = userData.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const stats = [
    { value: userData.events.length, label: 'Eventos criados' },
    { value: userData.tickets.filter((ticket) => ticket.status === 'CONFIRMED').length, label: 'Ingressos comprados' },
    { value: userData.tickets.filter((ticket) => ticket.entryStatus === 'ENTERED').length, label: 'Entradas em eventos' },
  ]

  const details = [
    { label: 'Nome', value: userData.name },
    { label: 'E-mail', value: userData.email },
    { label: 'Telefone', value: formatPhone(userData.cellphone) },
  ]

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page narrow>
        <section className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <Avatar className="size-24 rounded-full ring-2 ring-brand/40">
              {userData.avatar && <AvatarImage src={userData.avatar} alt="" className="object-cover" />}
              <AvatarFallback className="bg-brand/15 text-3xl font-semibold text-brand-soft">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl">{userData.name}</h1>
              <p className="mt-1 text-sm text-white/55">
                @{userData.username} · no EventPlace desde{' '}
                {new Date(userData.createdAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Badge variant="age">{userData.age === 'ADULT' ? 'Maior de 18' : 'Menor de 18'}</Badge>
                <Badge variant={userData.isVerified ? 'success' : 'warning'}>
                  {userData.isVerified ? 'E-mail confirmado' : 'E-mail não confirmado'}
                </Badge>
              </div>
            </div>
          </div>
          <Button asChild variant="brand" size="xl" className="self-center sm:self-auto">
            <Link to="/edit-profile">
              <Pencil aria-hidden />
              Editar perfil
            </Link>
          </Button>
        </section>

        <dl className="mt-5 grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5">
              <dd className="text-2xl font-bold tabular-nums text-white sm:text-3xl">{stat.value}</dd>
              <dt className="mt-1 text-xs leading-5 text-white/55 sm:text-sm">{stat.label}</dt>
            </div>
          ))}
        </dl>

        <section className="mt-5 rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold tracking-tight text-white">Dados pessoais</h2>
          <dl className="mt-4 divide-y divide-line">
            {details.map((item) => (
              <div key={item.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                <dt className="text-sm text-white/55 sm:w-32 sm:shrink-0">{item.label}</dt>
                <dd className="min-w-0 text-sm break-words text-white">{item.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <Button asChild variant="subtle" size="lg">
              <Link to="/profile/password">
                <KeyRound aria-hidden />
                Alterar senha
              </Link>
            </Button>
          </div>
        </section>
      </Page>
    </div>
  )
}
