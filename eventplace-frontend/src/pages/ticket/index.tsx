import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import type { TicketTypeDTO } from "@/interface/ticket-interface";
import api from "@/lib/api";

import { TicketCardSkeleton } from "@/components/skeleton/ticket-skeleton.index";
import { TicketCard } from "@/components/ticket";

import { FilterSelect } from "@/components/filter-select";
import { EmptyState, Page, PageHeader } from "@/components/page";
import { Input } from "@/components/ui/input";

export function TicketsPage() {
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketTypeDTO[]>([]);


  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [entryFilter, setEntryFilter] = useState("ALL");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Espera a pessoa parar de digitar antes de buscar.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let ignore = false;

    async function fetchTickets() {
      setLoading(true);

      try {
        const params = new URLSearchParams();

        if (debouncedSearch)
          params.append("q", debouncedSearch);

        if (statusFilter !== "ALL")
          params.append("status", statusFilter);

        if (entryFilter !== "ALL")
          params.append("entryStatus", entryFilter);

        const response = await api.get<TicketTypeDTO[]>(
          `/ticket/my?${params.toString()}`
        );

        if (!ignore) {
          setTickets(response.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchTickets();

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, statusFilter, entryFilter]);

  return (
    <Page>
      <PageHeader title="Meus ingressos" description="Mostre o código de entrada na portaria do evento." />

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="ticket-search" className="text-xs font-medium text-white/55">
            Buscar
          </label>
          <div className="relative">
            <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/40" />
            <Input
              id="ticket-search"
              placeholder="Nome do evento ou do ingresso"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <FilterSelect
            label="Pagamento"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "Todos" },
              { value: "CONFIRMED", label: "Pagos" },
              { value: "PENDING", label: "Pendentes" },
            ]}
          />
          <FilterSelect
            label="Entrada"
            value={entryFilter}
            onChange={setEntryFilter}
            options={[
              { value: "ALL", label: "Todos" },
              { value: "NOT_ENTERED", label: "Não usados" },
              { value: "ENTERED", label: "Usados" },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <TicketCardSkeleton key={i} />)
        ) : tickets.length > 0 ? (
          tickets.map((ticket) => <TicketCard key={ticket.id} {...ticket} />)
        ) : (
          <EmptyState
            title={search || statusFilter !== "ALL" || entryFilter !== "ALL" ? "Nenhum ingresso com esses filtros" : "Você ainda não tem ingressos"}
            description="Os ingressos que você comprar aparecem aqui, com o código de entrada."
          />
        )}
      </div>
    </Page>
  );
}
