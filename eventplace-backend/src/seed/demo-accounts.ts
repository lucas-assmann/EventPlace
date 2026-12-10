// Contas de demonstração criadas pelo seed. A senha é pública (está no
// README), então essas contas não podem trocar senha nem e-mail, nem ser
// excluídas: um visitante quebraria a demonstração para os próximos.
export const DEMO_EMAIL_DOMAIN = 'eventplace.demo';
export const DEMO_PASSWORD = 'demo1234';

export function isDemoAccount(email: string) {
  return email.toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}
