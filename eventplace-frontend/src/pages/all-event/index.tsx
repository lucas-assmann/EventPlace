import { EventCard } from "@/components/event-card";
import { EventCardSkeleton } from "@/components/skeleton/card-skeleton.index";
import { FilterSelect } from "@/components/filter-select";
import { cardGrid, EmptyState, Page, PageHeader } from "@/components/page";
import type { EventDTO } from "@/interface/event-interface";
import api from "@/lib/api";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export function AllEvents() {
  const [searchParams] = useSearchParams();
  const termo = searchParams.get("q") || "";

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [ageFilter, setAgeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DATE");

  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventDTO[]>([]);

  useEffect(() => {
    let ignore = false;

    async function fetchEvents() {
      setLoading(true);

      try {
        const params = new URLSearchParams();

        if (termo)
          params.append("q", termo);

        if (statusFilter !== "ALL")
          params.append("status", statusFilter);

        if (ageFilter !== "ALL")
          params.append("age", ageFilter);

        if (sortBy)
          params.append("sort", sortBy);

        const response = await api.get<EventDTO[]>(
          `/event?${params.toString()}`
        );

        if (!ignore)
          setEvents(response.data);

      } finally {
        if (!ignore)
          setLoading(false);
      }
    }

    fetchEvents();

    return () => {
      ignore = true;
    };

  }, [termo, statusFilter, ageFilter, sortBy]);

  const filteredEvents = [...events]
    .filter((event) => {
      if (
        statusFilter !== "ALL" &&
        event.status !== statusFilter
      )
        return false;

      if (
        ageFilter !== "ALL" &&
        event.appropriate_age !== ageFilter
      )
        return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === "DATE") {
        return (
          new Date(a.date).getTime() -
          new Date(b.date).getTime()
        );
      }

      return a.title.localeCompare(b.title);
    });

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page>
        <PageHeader
          title={termo ? `Resultados para “${termo}”` : "Todos os eventos"}
          description={
            loading
              ? undefined
              : `${filteredEvents.length} ${filteredEvents.length === 1 ? "evento encontrado" : "eventos encontrados"}.`
          }
        />

        <div className="mb-6 flex flex-wrap items-end gap-3">
          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "Todos" },
              { value: "WILL_HAPPEN", label: "Em breve" },
              { value: "ONGOING", label: "Em andamento" },
            ]}
          />
          <FilterSelect
            label="Classificação"
            value={ageFilter}
            onChange={setAgeFilter}
            options={[
              { value: "ALL", label: "Todas" },
              { value: "FREE", label: "Livre" },
              { value: "ADULT", label: "18+" },
            ]}
          />
          <FilterSelect
            label="Ordenar por"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: "DATE", label: "Data mais próxima" },
              { value: "NAME", label: "Nome (A–Z)" },
            ]}
          />
        </div>

        {loading ? (
          <div className={cardGrid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className={cardGrid}>
            {filteredEvents.map((event) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={termo ? `Nenhum evento para “${termo}”` : "Nenhum evento com esses filtros"}
            description="Tente outro termo de busca ou mude os filtros."
          />
        )}
      </Page>
    </div>
  );
}
