import { DialogDemo } from "@/components/dialog";
import { Button } from "@/components/ui/button";
import { Ticket, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { RadioGroupField, type RadioOption } from "../radio-group";
import { formatPrice } from "@/lib/utils";

type ApiError = { response?: { data?: { error?: string; message?: string } } };

export interface TicketOption {
  id: string;
  name: string;
  price: number;
  available: number;
}

interface TicketSelectorProps {
  tickets: TicketOption[];
  onBuy?: (ticket: TicketOption) => Promise<void>;
}

export function TicketSelector({
  tickets,
  onBuy,
}: TicketSelectorProps) {
  const [selected, setSelected] = useState(tickets[0].id);
  const [loading, setLoading] = useState(false);
  const [ageDialogOpen, setAgeDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTicket = tickets.find((t) => t.id === selected)!;

  const options: RadioOption[] = tickets.map((ticket) => ({
    id: ticket.id,
    label: ticket.name,
    description: ticket.available > 0 ? `${ticket.available} disponíveis` : "Esgotado",
    badge: formatPrice(ticket.price),
  }));

  async function handleBuy() {
    try {
      setLoading(true);
      setError(null);

      await onBuy?.(selectedTicket);
    } catch (err: unknown) {
      const data = (err as ApiError).response?.data;

      if (data?.error === "ENOUGH_AGE") {
        setAgeDialogOpen(true);
        return;
      }

      setError(data?.message ?? "Erro ao comprar ingresso.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5">
        <h2 className="text-lg font-semibold tracking-tight text-white">
          Ingressos
        </h2>

        <RadioGroupField
          options={options}
          value={selected}
          onValueChange={setSelected}
        />

        <div className="border-t border-line pt-5">
          <div className="mb-4 flex items-baseline justify-between">
            <span className="text-sm text-white/55">Total</span>

            <span className="text-xl font-semibold tabular-nums text-white">
              {formatPrice(selectedTicket.price)}
            </span>
          </div>

          <Button
            onClick={handleBuy}
            disabled={loading || selectedTicket.available <= 0}
            variant="brand"
            size="xl"
            className="w-full cursor-pointer"
          >
            <Ticket aria-hidden />

            {loading ? "Comprando..." : "Comprar ingresso"}
          </Button>

          {error && <p className="mt-3 text-center text-sm text-red-400">{error}</p>}
        </div>
      </div>

      <DialogDemo
        open={ageDialogOpen}
        onOpenChange={setAgeDialogOpen}
        variant="error"
        Icon={TriangleAlert}
        title="Idade insuficiente"
        description="Este evento é destinado apenas para maiores de 18 anos. Não é possível concluir a compra deste ingresso."
        showClose
      />
    </>
  );
}