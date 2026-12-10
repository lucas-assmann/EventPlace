import { Button } from "@/components/ui/button";
import { Page } from "@/components/page";
import api from "@/lib/api";
import { CheckCircle, Clock, Loader2, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

interface TicketResponse {
  id: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED";
}

interface QrResponse {
  qrcode: string;
  expiresAt: string;
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function PaymentPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const [qrCode, setQrCode] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const expired = expiresAt !== null && now >= expiresAt && !confirmed;

  // Cada geração troca o código de pagamento no banco. A trava evita a
  // segunda chamada do StrictMode, que deixaria o QR exibido sem validade.
  const requested = useRef(false);

  useEffect(() => {
    if (!ticketId || requested.current) return;
    requested.current = true;

    api
      .get<QrResponse>(`/ticket/qrcode/generate/${ticketId}`)
      .then((response) => {
        setQrCode(response.data.qrcode);
        setExpiresAt(new Date(response.data.expiresAt).getTime());
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        setError(err.response?.data?.message ?? "Não foi possível gerar o QR Code.");
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  // Relógio da reserva: atualiza a contagem a cada segundo até o prazo.
  useEffect(() => {
    if (expiresAt === null || confirmed) return;

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt, confirmed]);

  useEffect(() => {
    if (!ticketId || expired || error) return;

    const interval = setInterval(async () => {
      try {
        const response = await api.get<TicketResponse>(`/ticket/${ticketId}`);

        if (response.data.status === "CONFIRMED") {
          clearInterval(interval);
          setConfirmed(true);
        }
      } catch (err) {
        console.error(err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [ticketId, expired, error]);

  return (
    <div className="min-h-screen bg-zinc-950">
      <Page narrow className="max-w-lg!">
        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-center text-2xl font-bold tracking-tight text-white">
            {confirmed ? "Pagamento confirmado" : expired ? "Reserva expirada" : "Pague com Pix"}
          </h1>
          <p className="mt-2 text-center text-sm leading-6 text-white/60">
            {confirmed
              ? "O ingresso já está em Meus ingressos, com o código de entrada."
              : expired
                ? "O pagamento não foi feito em 10 minutos, e o ingresso voltou a ficar à venda."
                : "Escaneie o QR Code com o app do seu banco para concluir a compra."}
          </p>

          <div className="mt-7 flex justify-center">
            {confirmed ? (
              <CheckCircle aria-hidden className="size-16 text-emerald-300" />
            ) : loading ? (
              <div className="flex size-64 items-center justify-center rounded-xl bg-white/[0.04]">
                <Loader2 aria-label="Gerando QR Code" className="size-10 animate-spin text-brand-soft motion-reduce:animate-none" />
              </div>
            ) : expired ? (
              <Clock aria-hidden className="size-16 text-white/40" />
            ) : qrCode ? (
              <img src={qrCode} alt="QR Code do pagamento" className="size-64 rounded-xl bg-white p-3" />
            ) : (
              <div className="flex size-64 items-center justify-center rounded-xl border border-dashed border-white/15">
                <QrCode aria-hidden className="size-14 text-white/25" />
              </div>
            )}
          </div>

          {error && <p role="alert" className="mt-4 text-center text-sm text-red-300">{error}</p>}

          {!confirmed && !error && !expired && (
            <div className="mt-7 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-center">
              <p className="flex items-center justify-center gap-2 text-sm font-medium text-amber-200">
                <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
                Aguardando o pagamento
              </p>
              {expiresAt !== null && (
                <p className="mt-1 text-sm text-white/75">
                  Ingresso reservado por mais{" "}
                  <span className="font-semibold tabular-nums text-white">{formatRemaining(expiresAt - now)}</span>
                </p>
              )}
              <p className="mt-1 text-xs text-white/50">Esta página se atualiza sozinha quando o pagamento cai.</p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2">
            <Button variant={confirmed ? "brand" : "subtle"} size="xl" className="w-full cursor-pointer" onClick={() => navigate("/ticket")}>
              Ver meus ingressos
            </Button>
            {!confirmed && (
              <Button variant="ghost" size="lg" className="w-full cursor-pointer text-white/65 hover:bg-white/5 hover:text-white" onClick={() => navigate(-1)}>
                Voltar
              </Button>
            )}
          </div>
        </div>
      </Page>
    </div>
  );
}
