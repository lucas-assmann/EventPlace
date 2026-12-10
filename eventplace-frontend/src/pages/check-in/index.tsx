import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { CircleCheckBig, Search } from "lucide-react";
import { Page, PageHeader } from "@/components/page";
import { formatPrice } from "@/lib/utils";
import { useState } from "react";
import { useParams } from "react-router-dom";

interface TicketData {
  id: string;
  buyerName: string;
  buyerEmail: string | null;
  isCourtesy: boolean;
  ticketName: string;
  price: number;
  purchaseDate: string;
  entryStatus: "ENTERED" | "NOT_ENTERED";
  status: "PENDING" | "CONFIRMED" | "CANCELLED";
}

type ApiError = { response?: { data?: { message?: string } } };

function apiMessage(err: unknown, fallback: string) {
  return (err as ApiError).response?.data?.message ?? fallback;
}

export function CheckInPage() {
  const { eventId } = useParams();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  async function searchTicket(event?: React.FormEvent) {
    event?.preventDefault();
    const entryCode = code.trim().toUpperCase();

    if (!entryCode) {
      setFeedback({ type: "error", text: "Digite o código do ingresso." });
      return;
    }

    try {
      setLoading(true);
      setFeedback(null);

      const { data } = await api.get<TicketData>(`/ticket/checkin/${entryCode}`, {
        params: { eventId },
      });

      setTicket(data);
    } catch (err) {
      setTicket(null);
      setFeedback({ type: "error", text: apiMessage(err, "Ingresso não encontrado.") });
    } finally {
      setLoading(false);
    }
  }

  async function confirmCheckin() {
    try {
      setFeedback(null);
      await api.post("/ticket/checkin", {
        entryCode: code.trim().toUpperCase(),
        eventId,
      });

      setFeedback({ type: "success", text: "Entrada liberada!" });

      setTicket((old) =>
        old
          ? {
            ...old,
            entryStatus: "ENTERED",
          }
          : null
      );
    } catch (err) {
      setFeedback({ type: "error", text: apiMessage(err, "Erro ao realizar check-in.") });
    }
  }

  const blocked = ticket ? ticket.entryStatus === "ENTERED" || ticket.status !== "CONFIRMED" : false;
  const ticketState = !ticket
    ? null
    : ticket.entryStatus === "ENTERED"
      ? { label: "Já usado", variant: "destructive" as const }
      : ticket.status === "CONFIRMED"
        ? { label: "Pode entrar", variant: "success" as const }
        : { label: "Pagamento pendente", variant: "warning" as const };

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page narrow>
        <PageHeader title="Check-in" description="Digite o código de entrada que a pessoa mostra no ingresso." />

        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={searchTicket} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="checkin-code" className="sr-only">Código de entrada</label>
            <Input
              id="checkin-code"
              placeholder="Ex.: 78362BF96CA5"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
              autoComplete="off"
              className="h-12 font-mono text-base tracking-[0.12em] uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case"
            />
            <Button type="submit" variant="brand" size="xl" disabled={loading} className="h-12 cursor-pointer px-6">
              <Search aria-hidden />
              {loading ? "Buscando..." : "Buscar"}
            </Button>
          </form>

          {feedback && (
            <p role="status" className={`mt-4 text-sm ${feedback.type === "error" ? "text-red-300" : "text-emerald-300"}`}>
              {feedback.text}
            </p>
          )}
        </div>

        {ticket && ticketState && (
          <div className={`mt-6 rounded-2xl border bg-surface p-5 sm:p-6 ${blocked ? "border-red-500/30" : "border-emerald-500/30"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-white/55">{ticket.isCourtesy ? "Cortesia do organizador" : ticket.buyerEmail}</p>
                <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-white">{ticket.buyerName}</h2>
              </div>
              <Badge variant={ticketState.variant}>{ticketState.label}</Badge>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white/[0.04] px-4 py-3">
                <dt className="text-xs text-white/50">Ingresso</dt>
                <dd className="mt-0.5 text-sm font-medium text-white">{ticket.ticketName}</dd>
              </div>
              <div className="rounded-xl bg-white/[0.04] px-4 py-3">
                <dt className="text-xs text-white/50">Valor</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums text-white">
                  {ticket.isCourtesy ? "Cortesia" : formatPrice(Number(ticket.price))}
                </dd>
              </div>
              <div className="rounded-xl bg-white/[0.04] px-4 py-3">
                <dt className="text-xs text-white/50">Comprado em</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums text-white">
                  {new Date(ticket.purchaseDate).toLocaleDateString("pt-BR")}
                </dd>
              </div>
            </dl>

            <Button
              variant="brand"
              size="xl"
              className="mt-6 w-full cursor-pointer"
              disabled={blocked}
              onClick={confirmCheckin}
            >
              <CircleCheckBig aria-hidden />
              {ticket.entryStatus === "ENTERED"
                ? "Este ingresso já foi usado"
                : ticket.status !== "CONFIRMED"
                  ? "Pagamento não confirmado"
                  : "Liberar entrada"}
            </Button>
          </div>
        )}
      </Page>
    </div>
  );
}
