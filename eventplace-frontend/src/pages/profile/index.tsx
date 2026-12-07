import { InfoCard } from '@/components/info-card';
import { ProfileSkeleton } from '@/components/skeleton/profile-skeleton.index';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TypographyP } from "@/components/ui/typography";
import type { UserDTO } from '@/interface/user-interface';
import api from '@/lib/api';
import { Pencil } from 'lucide-react';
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

  const initials = userData?.name
    ? userData.username
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
    : ''

  return (
    <div className="p-4 gap-6 max-w-7xl mx-auto flex flex-col">
      {loading ? (
        <ProfileSkeleton />
      ) : (
        userData && (
          <div key={userData.id}>
            <div className="flex flex-col gap-4 bg-[#18181b] border-[0.5px] border-[rgba(124,58,237,0.2)] py-6 px-7 rounded-lg sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-10 sm:text-left">
                <Avatar className="border-white/10 bg-white/5 cursor-pointer h-32 w-32 rounded-full border-2">
                  {userData?.avatar ? (
                    <AvatarImage
                      src={userData.avatar}
                      alt={userData.name}
                      className="object-cover"
                    />
                  ) : (
                    <AvatarFallback className="bg-gray-900 border-2 border-[#7C3AED] text-[#7C3AED] text-[50px]">
                      {initials}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="flex flex-col gap-2">
                  <div>
                    <TypographyP className="border-none text-3xl font-bold text-white">{userData.name}</TypographyP>
                    <TypographyP className=" text-gray-500">@{userData.username}</TypographyP>
                    <TypographyP className="text-gray-500">
                      Entrou em{" "}
                      {new Date(userData.createdAt).toLocaleDateString("pt-BR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </TypographyP>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        userData.age === "ADULT"
                          ? "mt-1 h-6 border-purple-500/40 bg-purple-500/10 text-purple-400"
                          : "mt-1 h-6 border-yellow-500/40 bg-yellow-500/10 text-yellow-400"
                      }
                    >
                      {userData.age === "ADULT"
                        ? "Maior de 18 anos"
                        : "Menor de 18 anos"}
                    </Badge>

                    <Badge
                      className={
                        userData.isVerified
                          ? "mt-1 h-6 border-green-500/40 bg-green-500/10 text-green-400"
                          : "mt-1 h-6 border-red-500/40 bg-red-500/10 text-red-400"
                      }
                    >
                      {userData.isVerified ? "Verificado" : "Não verificado"}
                    </Badge>
                  </div>
                </div>
              </div>
              <div>
                <Link to="/edit-profile">
                  <Button variant="event" className="cursor-pointer h-10 mt-4">
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar perfil
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoCard title={String(userData.events.length)} description="Eventos criados" />
              <InfoCard
                title={String(userData.tickets.filter((ticket) => ticket.status === "CONFIRMED").length)}
                description="Ingressos comprados"
              />
              <InfoCard
                title={String(userData.tickets.filter((ticket) => ticket.entryStatus === "ENTERED").length)}
                description="Check-ins feitos"
              />
            </div>

            <div className="flex flex-col bg-[#18181b] border-[0.5px] border-[rgba(124,58,237,0.2)] py-6 px-7 rounded-lg justify-between mt-6">
              <Label className="text-white text-2xl font-bold">Dados Pessoais</Label>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 uppercase">
                <div className="flex flex-col gap-2">
                  <Label className="text-gray-500 font-normal">Nome</Label>
                  <Input type="text" className="bg-black border-[0.5px] border-gray-500 h-12 text-white" value={userData.name} readOnly />
                </div>
                <div className="flex flex-col gap-2">
                  <Label className="text-gray-500 font-normal">Email</Label>
                  <Input type="email" className="bg-black border-[0.5px] border-gray-500 h-12 text-white" value={userData.email} readOnly />
                </div>
                <div className="flex flex-col gap-2">
                  <Label className="text-gray-500 font-normal">Telefone</Label>
                  <Input type="text" className="bg-black border-[0.5px] border-gray-500 h-12 text-white" value={userData.cellphone} readOnly />
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  )
}