import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TicketType } from "@/interface/event-interface";
import api from "@/lib/api";
import { Gift, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface Courtesy {
  id: string;
  guestName: string | null;
  entryCode: string;
  entryStatus: "ENTERED" | "NOT_ENTERED";
  ticketType: { name: string };
}

interface CourtesyPanelProps {
  eventId: string;
  ticketTypes: TicketType[];
  onStockChange: () => void;
}

type ApiError = { response?: { data?: { message?: string | string[] } } };

function apiMessage(err: unknown, fallback: string) {
  const message = (err as ApiError).response?.data?.message;
  return Array.isArray(message) ? message.join(" ") : message ?? fallback;
}

// O organizador não compra ingresso do próprio evento: ele separa
// cortesias para convidados, que descontam do estoque e entram no check-in.
export function CourtesyPanel({ eventId, ticketTypes, onStockChange }: CourtesyPanelProps) {
  const [courtesies, setCourtesies] = useState<Courtesy[]>([]);
  const [ticketTypeId, setTicketTypeId] = useState(ticketTypes[0]?.id ?? "");
  const [guestName, setGuestName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .get<Courtesy[]>(`/ticket/courtesy/event/${eventId}`)
      .then((response) => setCourtesies(response.data))
      .catch((err) => setError(apiMessage(err, "Não foi possível carregar as cortesias.")));
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await api.post("/ticket/courtesy", { ticketTypeId, guestName });
      setGuestName("");
      load();
      onStockChange();
    } catch (err) {
      setError(apiMessage(err, "Não foi possível reservar a cortesia."));
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id: string) {
    try {
      setError(null);
      await api.delete(`/ticket/courtesy/${id}`);
      load();
      onStockChange();
    } catch (err) {
      setError(apiMessage(err, "Não foi possível cancelar a cortesia."));
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-white/7 bg-zinc-900 p-5">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Gift className="h-4 w-4 text-purple-400" />
          Reservar cortesias
        </h2>
        <p className="mt-1 text-xs text-white/40">
          Você é o organizador: em vez de comprar, separe ingressos para convidados. Eles descontam do estoque e
          entram pelo código no check-in.
        </p>
      </div>

      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        <div>
          <Label className="text-white/60">Tipo de ingresso</Label>
          <select
            value={ticketTypeId}
            onChange={(e) => setTicketTypeId(e.target.value)}
            className="mt-1 h-10 w-full rounded-md border border-white/15 bg-black px-3 text-sm text-white outline-none focus:border-purple-500/50"
          >
            {ticketTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} ({type.quantity} {type.quantity === 1 ? "disponível" : "disponíveis"})
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label className="text-white/60">Nome do convidado</Label>
          <Input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Ana Souza"
            maxLength={60}
            className="mt-1 border-white/15 bg-black text-white"
          />
        </div>

        <Button
          type="submit"
          disabled={saving || guestName.trim().length < 2}
          className="w-full cursor-pointer bg-purple-600 font-semibold text-white hover:bg-purple-500"
        >
          {saving ? "Reservando..." : "Reservar cortesia"}
        </Button>
      </form>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {courtesies.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-white/7 pt-4">
          <p className="text-xs uppercase tracking-widest text-white/30">
            {courtesies.length} {courtesies.length === 1 ? "cortesia" : "cortesias"}
          </p>
          {courtesies.map((courtesy) => (
            <div
              key={courtesy.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-white/7 bg-black/40 p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{courtesy.guestName}</p>
                <p className="text-xs text-white/40">
                  {courtesy.ticketType.name} ·{" "}
                  <span className="font-mono text-purple-300">{courtesy.entryCode}</span>
                </p>
              </div>
              {courtesy.entryStatus === "ENTERED" ? (
                <span className="shrink-0 text-xs text-green-400">Entrou</span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Cancelar cortesia de ${courtesy.guestName}`}
                  className="shrink-0 cursor-pointer text-white/40 hover:text-red-400"
                  onClick={() => handleCancel(courtesy.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
