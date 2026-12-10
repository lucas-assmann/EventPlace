import { EventCard } from "@/components/event-card";
import { EventCardSkeleton } from "@/components/skeleton/card-skeleton.index";
import { cardGrid, EmptyState, Page, PageHeader } from "@/components/page";
import { publicStatus } from "@/lib/event-status";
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

        const open = eventsResponse.data.filter(
          (event) => publicStatus(event.status, event.endAt) !== "FINISHED",
        );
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
      <Page>
        <PageHeader
          title="Perto de você"
          description={
            place && events.length > 0
              ? scope === "city"
                ? `Eventos abertos em ${place.city}, ${place.state}.`
                : `Nenhum evento aberto em ${place.city}. Mostrando os de ${place.state}.`
              : "Eventos na cidade do endereço do seu perfil."
          }
        />

        {loading ? (
          <div className={cardGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className={cardGrid}>
            {events.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={place ? `Nenhum evento aberto em ${place.state}` : "Seu perfil não tem endereço"}
            description={
              place
                ? "Veja todos os eventos para encontrar algo em outra cidade."
                : "Cadastre seu endereço no perfil para ver os eventos perto de você."
            }
          />
        )}
      </Page>
    </div>
  );
}
