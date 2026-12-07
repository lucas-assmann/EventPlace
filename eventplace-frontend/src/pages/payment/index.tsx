import { Button } from "@/components/ui/button";
import { TypographyH2, TypographyP } from "@/components/ui/typography";
import api from "@/lib/api";
import { CheckCircle, Loader2, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

interface TicketResponse {
  id: string;
  status: "PENDING" | "CONFIRMED";
}

export function PaymentPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const [qrCode, setQrCode] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  // Cada geração troca o código de pagamento no banco. A trava evita a
  // segunda chamada do StrictMode, que deixaria o QR exibido sem validade.
  const requested = useRef(false);

  useEffect(() => {
    if (!ticketId || requested.current) return;
    requested.current = true;

    api
      .get(`/ticket/qrcode/generate/${ticketId}`)
      .then((response) => {
        setQrCode(response.data);
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        setError(err.response?.data?.message ?? "Não foi possível gerar o QR Code.");
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  useEffect(() => {
    if (!ticketId) return;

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
  }, [ticketId]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.35),transparent_35%),linear-gradient(180deg,#05030a_0%,#09060f_100%)] px-4">
      <div className="w-full max-w-md rounded-3xl border border-violet-500/20 bg-[#09060f]/95 p-8 shadow-[0_32px_90px_-28px_rgba(124,58,237,0.7)] backdrop-blur-xl">

        <TypographyH2 className="border-none p-0 text-center text-white">
          Pagamento via QR Code
        </TypographyH2>

        <TypographyP className="mt-2 text-center text-zinc-400">
          Escaneie o QR Code abaixo para concluir a compra do ingresso.
        </TypographyP>

        <div className="mt-8 flex justify-center">
          {confirmed ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle className="h-16 w-16 text-emerald-400" />
              <p className="text-lg font-semibold text-white">Pagamento confirmado!</p>
              <p className="text-sm text-zinc-400">O ingresso já está em "Meus ingressos".</p>
            </div>
          ) : loading ? (
            <Loader2 className="h-16 w-16 animate-spin text-violet-400" />
          ) : qrCode ? (
            <img
              src={qrCode}
              alt="QR Code"
              className="rounded-xl bg-white p-4"
            />
          ) : (
            <div className="flex h-64 w-64 items-center justify-center rounded-xl border border-dashed border-zinc-700">
              <QrCode className="h-16 w-16 text-zinc-600" />
            </div>
          )}
        </div>

        {error && (
          <p className="mt-4 text-center text-sm text-red-400">{error}</p>
        )}

        {!confirmed && !error && (
        <div className="mt-8 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">
          <p className="text-center text-sm text-yellow-300">
            ⏳ Aguardando confirmação do pagamento...
          </p>

          <p className="mt-2 text-center text-xs text-zinc-400">
            Esta página será atualizada automaticamente assim que o pagamento
            for confirmado.
          </p>
        </div>
        )}

        <Button
          variant="event"
          className="mt-6 w-full text-zinc-300 cursor-pointer"
          onClick={() => navigate("/ticket")}
        >
          Ver meus ingressos
        </Button>

        <Button
          variant="outline"
          className="mt-3 w-full cursor-pointer"
          onClick={() => navigate(-1)}
        >
          Voltar
        </Button>
      </div>
    </div>
  );
}