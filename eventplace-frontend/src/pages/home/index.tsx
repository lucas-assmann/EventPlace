import { EventCard } from "@/components/event-card";
import { EventCardSkeleton } from "@/components/skeleton/card-skeleton.index";
import { cardGrid, EmptyState, Page, PageHeader } from "@/components/page";
import type { EventDTO } from "@/interface/event-interface";
import api from "@/lib/api";
import { useEffect, useState } from "react";

export function Home() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventDTO[]>([]);

  useEffect(() => {
    api.get<EventDTO[]>("/event")
      .then((response) => setEvents(response.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page>
        <PageHeader
          title="Eventos em destaque"
          description="Shows, feiras e festivais com ingressos à venda."
        />

        {loading ? (
          <div className={cardGrid}>
            {Array.from({ length: 8 }).map((_, i) => (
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
            title="Nenhum evento à venda agora"
            description="Quando um organizador publicar um evento, ele aparece aqui."
          />
        )}
      </Page>
    </div>
  );
}