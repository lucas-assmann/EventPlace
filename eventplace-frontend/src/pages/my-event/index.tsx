import { MyEventCard } from "@/components/my-event-card";
import { EventCardSkeleton } from "@/components/skeleton/card-skeleton.index";
import { cardGrid, EmptyState, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventDTO } from "@/interface/event-interface";
import api from "@/lib/api";
import { useEffect, useState } from "react";

export function MyEvent() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventDTO[]>([]);
  // Antes, os erros de excluir, iniciar e finalizar só iam para o console.
  const [actionError, setActionError] = useState<string | null>(null);

  function showError(error: unknown, fallback: string) {
    const message = (error as { response?: { data?: { message?: string | string[] } } })
      .response?.data?.message;
    setActionError(Array.isArray(message) ? message.join(" ") : message ?? fallback);
  }

  const priority: Record<string, number> = {
    ONGOING: 0,
    WILL_HAPPEN: 1,
    FINISHED: 2,
  };

  const sortedEvents = [...events].sort(
    (a, b) => (priority[a.status] ?? 999) - (priority[b.status] ?? 999)
  );

  useEffect(() => {
    api
      .get<EventDTO[]>("/event/my")
      .then((response) => setEvents(response.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function deleteEvent(id: string) {
    try {
      setActionError(null);
      await api.delete(`/event/${id}`);

      setEvents((prev) => prev.filter((event) => event.id !== id));
    } catch (error) {
      showError(error, "Não foi possível excluir o evento.");
    }
  }

  const handleStart = async (id: string) => {
    try {
      setActionError(null);
      await api.patch(`/event/${id}/start`);

      setEvents((prev) =>
        prev.map((event) =>
          event.id === id
            ? {
              ...event,
              status: "ONGOING",
            }
            : event
        )
      );
    } catch (error) {
      showError(error, "Não foi possível iniciar o evento.");
    }
  };

  const handleFinish = async (id: string) => {
    try {
      setActionError(null);
      await api.patch(`/event/${id}/finish`);

      setEvents((prev) =>
        prev.map((event) =>
          event.id === id
            ? {
              ...event,
              status: "FINISHED",
            }
            : event
        )
      );
    } catch (error) {
      showError(error, "Não foi possível finalizar o evento.");
    }
  };


  return (
    <div className="min-h-screen bg-zinc-950">
      <Page>
        <PageHeader
          title="Meus eventos"
          description="Acompanhe as vendas, faça o check-in e controle o início e o fim de cada evento."
          actions={
            <Button asChild variant="brand" size="xl">
              <Link to="/new-event">
                <Plus aria-hidden />
                Criar evento
              </Link>
            </Button>
          }
        />

        {actionError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
          >
            {actionError}
          </div>
        )}

        {loading ? (
          <div className={cardGrid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className={cardGrid}>
            {sortedEvents.map((event) => (
              <MyEventCard
                key={event.id}
                {...event}
                onStart={handleStart}
                onFinish={handleFinish}
                onDelete={deleteEvent}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Você ainda não criou nenhum evento"
            description="Crie um evento para começar a vender ingressos."
          />
        )}
      </Page>
    </div>
  );
}