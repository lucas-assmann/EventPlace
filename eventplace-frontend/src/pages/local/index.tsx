import { EventCard } from "@/components/event-card";
import { EventCardSkeleton } from "@/components/skeleton/card-skeleton.index";
import { TypographyH1, TypographyP } from "@/components/ui/typography";
import type { EventDTO } from "@/interface/event-interface";
import type { UserDTO } from "@/interface/user-interface";
import api from "@/lib/api";
import { useEffect, useState } from "react";

// Eventos na cidade do usuário primeiro; se não houver, os do mesmo estado.
// Encerrados ficam de fora.
export function LocalEvent() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventDTO[]>([]);
  const [place, setPlace] = useState<{ city: string; state: string } | null>(null);
  const [scope, setScope] = useState<"city" | "state">("city");

  useEffect(() => {
    let ignore = false;

    Promise.all([api.get<UserDTO>("/user"), api.get<EventDTO[]>("/event")])
      .then(([userResponse, eventsResponse]) => {
        if (ignore) return;

        const home = userResponse.data.localization[0];
        if (!home) return;

        const open = eventsResponse.data.filter((event) => event.status !== "FINISHED");
        const sameCity = open.filter((event) =>
          event.localization.some(
            (local) => local.city === home.city && local.state === home.state,
          ),
        );
        const sameState = open.filter((event) =>
          event.localization.some((local) => local.state === home.state),
        );

        setPlace({ city: home.city, state: home.state });
        setScope(sameCity.length > 0 ? "city" : "state");
        setEvents(sameCity.length > 0 ? sameCity : sameState);
      })
      .catch(console.error)
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950">
      <main className="mx-auto max-w-7xl px-4 py-10 ">
        <div className="ml-3 border-b-2 border-purple-500/50 pb-3">
          <TypographyH1 className="w-full font-bold text-white">
            Próximos de{" "}
            <span className="text-4xl sm:text-5xl md:text-[56px] font-bold text-[#7C3AED]">
              você
            </span>
          </TypographyH1>
          {place && events.length > 0 && (
            <TypographyP className="text-zinc-400">
              {scope === "city"
                ? `Eventos em ${place.city} (${place.state}).`
                : `Nenhum evento em ${place.city}. Mostrando os de ${place.state}.`}
            </TypographyP>
          )}
        </div>

        {loading ? (
          <div className="mt-6 ml-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className="mt-6 ml-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        ) : (
          <div className="mt-10 flex justify-center">
            <TypographyP className="text-lg text-zinc-400">
              {place
                ? `Ainda não há eventos abertos em ${place.state}.`
                : "Cadastre seu endereço no perfil para ver os eventos perto de você."}
            </TypographyP>
          </div>
        )}
      </main>
    </div>
  );
}
