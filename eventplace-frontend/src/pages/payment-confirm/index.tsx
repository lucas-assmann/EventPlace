import api from "@/lib/api";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

export function PaymentConfirm() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get("code");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    code ? "loading" : "error"
  );

  const [message, setMessage] = useState(
    code ? "" : "Código inválido."
  );

  // O código vale uma vez só: a trava impede a segunda chamada (o
  // StrictMode roda o efeito duas vezes em desenvolvimento).
  const requested = useRef(false);

  useEffect(() => {
    if (!code || requested.current) return;
    requested.current = true;

    api
      .get(`/ticket/payment/confirm?code=${code}`)
      .then((res) => {
        setStatus("success");
        setMessage(res.data);
      })
      .catch((err: { response?: { data?: { message?: string } } }) => {
        setStatus("error");
        setMessage(err.response?.data?.message ?? "Não foi possível confirmar o pagamento.");
      });
  }, [code]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center text-white">

        {status === "loading" && (
          <>
            <Loader2 aria-hidden className="mx-auto size-12 animate-spin text-brand-soft motion-reduce:animate-none" />
            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              Confirmando o pagamento
            </h1>
            <p className="mt-2 text-sm text-white/60">
              Aguarde alguns segundos.
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle aria-hidden className="mx-auto size-14 text-emerald-300" />

            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              Pagamento confirmado
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/60">
              {message}
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle aria-hidden className="mx-auto size-14 text-red-300" />

            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              Pagamento não confirmado
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/60">
              {message}
            </p>
          </>
        )}

        {status !== "loading" && (
          <Link
            to="/ticket"
            className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Ver meus ingressos
          </Link>
        )}
      </div>
    </div>
  );
}