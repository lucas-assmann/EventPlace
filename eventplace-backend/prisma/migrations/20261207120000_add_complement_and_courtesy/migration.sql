-- Complemento do endereco, opcional, no usuario e no evento.
ALTER TABLE "user_localization" ADD COLUMN "complement" TEXT;
ALTER TABLE "event_localization" ADD COLUMN "complement" TEXT;

-- Cortesias: ingresso separado pelo organizador, sem pagamento, com o nome do convidado.
ALTER TABLE "Ticket" ADD COLUMN "isCourtesy" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Ticket" ADD COLUMN "guestName" TEXT;
