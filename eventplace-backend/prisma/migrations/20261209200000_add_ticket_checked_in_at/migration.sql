-- Hora da entrada no check-in, opcional (ingressos antigos ficam sem ela).
ALTER TABLE "Ticket" ADD COLUMN "checkedInAt" TIMESTAMP(3);
