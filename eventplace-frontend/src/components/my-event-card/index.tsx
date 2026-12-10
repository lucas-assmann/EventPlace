import { Button } from "@/components/ui/button";
import type { EventDTO } from "@/interface/event-interface";
import {
  CalendarDays,
  MapPin,
  ScanLine,
  Play,
  Square,
  Ticket,
  Trash2,
  TriangleAlert,
  Users,
  Pencil,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DialogDemo } from "../dialog";
import { EventTags } from "@/components/event-tags";

interface MyEventCardProps extends EventDTO {
  onStart: (id: string) => void;
  onFinish: (id: string) => void;
  onDelete: (id: string) => void;
}

export function MyEventCard({
  id,
  title,
  appropriate_age,
  localization,
  date,
  ticketType,
  banner,
  max_person_quantity,
  status,
  onStart,
  onFinish,
  onDelete,
  totalCheckins,
}: MyEventCardProps) {
  const [openStart, setOpenStart] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openFinish, setOpenFinish] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  const availableTickets =
    ticketType?.reduce((acc, ticket) => acc + ticket.quantity, 0) ?? 0;

  const isFinished = status === "FINISHED";


  // A API só aceita iniciar a partir de 2 horas antes do horário marcado.
  // O horário de agora é lido uma vez, ao montar o card (regra de pureza do React).
  const [now] = useState(() => Date.now());
  const startsAt = new Date(new Date(date).getTime() - 2 * 60 * 60 * 1000);
  const tooEarly = startsAt.getTime() > now;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      {banner && !bannerFailed ? (
        <img
          src={banner}
          alt=""
          onError={() => setBannerFailed(true)}
          className={`aspect-[16/9] w-full object-cover ${isFinished ? "opacity-60 grayscale" : ""}`}
        />
      ) : (
        <div className="flex aspect-[16/9] w-full items-center justify-center bg-linear-to-br from-surface-2 to-brand/15">
          <Ticket aria-hidden className="size-10 text-brand-soft/40" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <EventTags status={status} age={appropriate_age} />

        <h3 className="mt-3 line-clamp-2 text-lg leading-snug font-semibold tracking-tight text-white">
          <Link to={`/event/${id}`} className="hover:text-brand-soft">{title}</Link>
        </h3>

        <div className="mt-3 flex flex-col gap-1.5 text-sm text-white/65">
          <span className="flex items-center gap-2">
            <CalendarDays aria-hidden className="size-4 shrink-0 text-brand-soft" />
            {new Date(date).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })}
          </span>
          <span className="flex items-center gap-2">
            <MapPin aria-hidden className="size-4 shrink-0 text-brand-soft" />
            <span className="truncate">
              {localization?.[0] ? `${localization[0].city}, ${localization[0].state}` : "Local não informado"}
            </span>
          </span>
        </div>

        <dl className="mt-4 mb-5 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-white/[0.04] px-3 py-2">
            <dt className="text-xs text-white/50">Disponíveis</dt>
            <dd className="text-base font-semibold tabular-nums text-white">
              {availableTickets.toLocaleString("pt-BR")}
              <span className="text-xs font-normal text-white/45"> de {max_person_quantity.toLocaleString("pt-BR")}</span>
            </dd>
          </div>
          <div className="rounded-lg bg-white/[0.04] px-3 py-2">
            <dt className="text-xs text-white/50">Check-ins</dt>
            <dd className="text-base font-semibold tabular-nums text-white">{(totalCheckins ?? 0).toLocaleString("pt-BR")}</dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4">
          {status === "WILL_HAPPEN" && (
            <>
              <Button
                onClick={() => setOpenStart(true)}
                disabled={tooEarly}
                variant="brand"
                size="xl"
                className="w-full cursor-pointer disabled:cursor-not-allowed"
              >
                <Play aria-hidden />
                Iniciar evento
              </Button>
              {tooEarly && (
                <p className="text-center text-xs text-white/50">
                  Disponível a partir de{" "}
                  {startsAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="subtle" size="lg" className="cursor-pointer">
                  <Link to={`/event/${id}/edit`}>
                    <Pencil aria-hidden />
                    Editar
                  </Link>
                </Button>
                <Button variant="danger" size="lg" className="cursor-pointer" onClick={() => setOpenDelete(true)}>
                  <Trash2 aria-hidden />
                  Excluir
                </Button>
              </div>
            </>
          )}

          {status === "ONGOING" && (
            <>
              <Button asChild variant="brand" size="xl" className="w-full">
                <Link to={`/ticket/check-in/${id}`}>
                  <ScanLine aria-hidden />
                  Fazer check-in
                </Link>
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="subtle" size="lg">
                  <Link to={`/event/checkins/${id}`}>
                    <Users aria-hidden />
                    Quem entrou
                  </Link>
                </Button>
                {/* Durante o evento, só descrição, banner e telefone mudam. */}
                <Button asChild variant="subtle" size="lg">
                  <Link to={`/event/${id}/edit`}>
                    <Pencil aria-hidden />
                    Editar
                  </Link>
                </Button>
              </div>
              <Button variant="danger" size="lg" className="w-full cursor-pointer" onClick={() => setOpenFinish(true)}>
                <Square aria-hidden />
                Finalizar evento
              </Button>
            </>
          )}

          {status === "FINISHED" && (
            <Button asChild variant="subtle" size="lg" className="w-full">
              <Link to={`/event/checkins/${id}`}>
                <Users aria-hidden />
                Ver quem entrou
              </Link>
            </Button>
          )}
        </div>
      </div>
      <>
        <DialogDemo
          open={openStart}
          onOpenChange={setOpenStart}
          variant="info"
          Icon={TriangleAlert}
          title="Iniciar evento?"
          description="Após iniciar, os participantes poderão realizar check-in."
        >
          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="subtle"
              size="lg"
              className="cursor-pointer"
              onClick={() => setOpenStart(false)}
            >
              Cancelar
            </Button>

            <Button
              variant="brand"
              size="lg"
              className="cursor-pointer"
              onClick={() => {
                onStart(id);
                setOpenStart(false);
              }}
            >
              Sim, iniciar
            </Button>
          </div>
        </DialogDemo>

        <DialogDemo
          open={openFinish}
          onOpenChange={setOpenFinish}
          variant="error"
          Icon={TriangleAlert}
          title="Encerrar evento?"
          description="Essa ação marcará o evento como encerrado e não poderá ser desfeita."
        >
          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="subtle"
              size="lg"
              className="cursor-pointer"
              onClick={() => setOpenFinish(false)}
            >
              Cancelar
            </Button>

            <Button
              variant="dangerSolid"
              size="lg"
              className="cursor-pointer"
              onClick={() => {
                onFinish(id);
                setOpenFinish(false);
              }}
            >
              Sim, encerrar
            </Button>
          </div>
        </DialogDemo>
        <DialogDemo
          open={openDelete}
          onOpenChange={setOpenDelete}
          variant="error"
          Icon={TriangleAlert}
          title="Excluir evento?"
          description="Esta ação excluirá permanentemente o evento. Ela não poderá ser desfeita."
        >
          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="subtle"
              size="lg"
              className="cursor-pointer"
              onClick={() => setOpenDelete(false)}
            >
              Cancelar
            </Button>

            <Button
              className="cursor-pointer bg-red-600 hover:bg-red-700 text-white"
              onClick={() => {
                onDelete(id);
                setOpenDelete(false);
              }}
            >
              Sim, excluir
            </Button>
          </div>
        </DialogDemo>
      </>
    </div>
  );
}