// O teste de ponta a ponta grava e apaga dados de verdade. Ele só roda com
// um banco próprio, em DATABASE_URL_TEST, para nunca tocar no banco do app
// por engano. Sem essa variável, a suíte é pulada.
if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
}
