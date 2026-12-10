import api from "@/lib/api";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import { Page, PageHeader } from "@/components/page";
import { Input } from "@/components/ui/input";

import { Clock, Search, Ticket } from "lucide-react";
import { EventCheckinSkeleton } from "@/components/skeleton/event-checkin.index";

interface CheckinUser {
  id: string;
  createdAt: string;
  checkedInAt: string | null;
  isCourtesy: boolean;
  guestName: string | null;

  user: {
    name: string;
    email: string;
  };

  ticketType: {
    name: string;
  };
}

// Na cortesia, quem entrou é o convidado, e não o organizador.
function participantName(ticket: CheckinUser) {
  return ticket.isCourtesy ? ticket.guestName ?? "Convidado" : ticket.user.name;
}

export function EventCheckinsPage() {
  const { eventId } = useParams();

  const [users, setUsers] = useState<CheckinUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);

        const { data } = await api.get(
          `/ticket/checkin/event/${eventId}`
        );

        setUsers(data);
      } finally {
        setLoading(false);
      }
    }

    if (eventId) {
      load();
    }
  }, [eventId]);


  const filtered = useMemo(() => {
    return users.filter((user) =>
      participantName(user)
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [search, users]);

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page>
        <PageHeader
          title="Quem entrou"
          description={
            loading
              ? "Carregando as entradas do evento."
              : users.length === 1
                ? "1 pessoa já entrou no evento."
                : `${users.length} pessoas já entraram no evento.`
          }
        />

        <div className="relative mb-5 max-w-md">
          <label htmlFor="checkin-search" className="sr-only">Buscar participante</label>
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" />
          <Input
            id="checkin-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar pelo nome"
            className="pl-9"
          />
        </div>

        <ul className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => <EventCheckinSkeleton key={index} />)
          ) : filtered.length === 0 ? (
            <li className="px-5 py-12 text-center text-sm text-white/55">
              {users.length === 0 ? "Ninguém entrou ainda." : "Ninguém com esse nome entrou."}
            </li>
          ) : (
            filtered.map((ticket) => (
              <li key={ticket.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">{participantName(ticket)}</p>
                  <p className="truncate text-sm text-white/55">
                    {ticket.isCourtesy ? "Cortesia do organizador" : ticket.user.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-white/65">
                  <span className="flex items-center gap-2">
                    <Ticket aria-hidden className="size-4 text-brand-soft" />
                    {ticket.ticketType.name}
                  </span>
                  {/* Ingressos que entraram antes da coluna nova não têm a hora. */}
                  <span className="flex items-center gap-2 tabular-nums sm:w-36">
                    <Clock aria-hidden className="size-4 text-brand-soft" />
                    {ticket.checkedInAt
                      ? new Date(ticket.checkedInAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
                      : "Sem horário"}
                  </span>
                </div>
              </li>
            ))
          )}
        </ul>
      </Page>
    </div>
  );
}
