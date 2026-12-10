-- Troca de e-mail: o e-mail novo fica pendente ate a confirmacao.
ALTER TABLE "user_verification" ADD COLUMN "newEmail" TEXT;
