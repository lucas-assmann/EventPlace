# EventPlace

Plataforma de eventos. Organizadores criam eventos com vários tipos de ingresso e controlam a entrada. O público compra o ingresso com Pix, recebe um código de entrada e avalia o evento depois. Comecei o projeto em abril de 2026. Em dezembro de 2026 ele passou por uma reformulação, com a mesma stack.

**Site no ar:** https://eventplace-theta.vercel.app

> **Contas de demonstração:** `cliente@eventplace.demo` e `organizador@eventplace.demo`, as duas com a senha `demo1234`. Nelas não dá para trocar a senha nem o e-mail, nem excluir a conta. Também dá para criar uma conta nova na tela de cadastro.
>
> A API roda no plano gratuito do Render e dorme depois de um tempo sem uso. O primeiro acesso depois disso pode levar uns 50 segundos.

![Página inicial no desktop](docs/capturas/home-desktop.png)

| Página do evento | Meus ingressos | Celular |
|---|---|---|
| ![Página do evento](docs/capturas/evento-desktop.png) | ![Meus ingressos](docs/capturas/ingressos-desktop.png) | ![Evento no celular](docs/capturas/evento-celular.png) |

| Meus eventos (organizador) | Check-in na portaria |
|---|---|
| ![Meus eventos](docs/capturas/meus-eventos-desktop.png) | ![Check-in](docs/capturas/checkin-desktop.png) |

## O que dá para fazer
**Como público:**
- buscar eventos por nome, status e classificação etária;
- ver os eventos da sua cidade;
- comprar ingressos de um ou mais tipos, como pista e camarote. O ingresso fica reservado por 10 minutos até o pagamento;
- pagar com um Pix simulado: o QR Code abre um link do próprio site que confirma o pagamento. Nada é cobrado;
- ver os ingressos com o código de entrada e filtrar por pagamento e por uso;
- avaliar o evento nas 24 horas depois do fim;
- editar o perfil e trocar a senha.

**Como organizador:**
- criar e editar eventos com banner, line-up, endereço preenchido pelo CEP, classificação etária e tipos de ingresso;
- iniciar o evento, a partir de 2 horas antes do horário, e finalizá-lo;
- fazer o check-in pelo código de entrada e ver quem já entrou;
- reservar cortesias para convidados.

Depois da primeira venda, o título, a data, o endereço, a classificação e a lotação ficam travados, para não mudar o que as pessoas compraram.

## Tecnologias
- **Back-end:** NestJS 11, TypeScript, Prisma 7, PostgreSQL (Neon), JWT, Argon2, class-validator, Nodemailer e QR Code. Testes com Jest.
- **Front-end:** React 19, TypeScript, Vite, React Router, Tailwind CSS 4, shadcn/ui, React Hook Form com Zod e Axios. Testes com Vitest.
- **Hospedagem:** Render (API), Vercel (site) e Neon (banco).

## Estrutura
- [`eventplace-backend/`](eventplace-backend): a API. O [README do back-end](eventplace-backend/README.md) explica como rodar e lista as variáveis de ambiente e as rotas.
- [`eventplace-frontend/`](eventplace-frontend): a aplicação web. O [README do front-end](eventplace-frontend/README.md) explica como rodar.
- [`docs/capturas/`](docs/capturas): as telas acima.

## Rodando localmente
Você precisa do Node.js 24 e de um banco PostgreSQL. Um banco gratuito do [Neon](https://neon.tech) serve.

```bash
git clone https://github.com/lucas-assmann/EventPlace.git
cd EventPlace

# API, em http://localhost:3000
cd eventplace-backend
npm install
cp .env.example .env    # preencha DATABASE_URL, JWT_SECRET e API_FRONTEND_URL
npx prisma migrate deploy
npm run seed            # eventos, ingressos e as contas de demonstração
npm run start:dev

# Em outro terminal: o site, em http://localhost:5173
cd eventplace-frontend
npm install
cp .env.example .env
npm run dev
```

## A reformulação
A versão original está na tag [`v1-original`](https://github.com/lucas-assmann/EventPlace/tree/v1-original). A reformulação foi feita em fases:
1. **Segurança:**
   - o hash da senha saiu das respostas;
   - os códigos de verificação ficaram fortes e com validade;
   - o login passou a aceitar várias sessões, com a mesma mensagem para e-mail ou senha errados;
   - a API confere o dono do ingresso antes de gerar o QR do pagamento e não sobe sem as variáveis obrigatórias.
2. **Bugs do back-end:**
   - código de entrada único por ingresso;
   - compra numa transação, sem vender além do estoque;
   - estoque certo na confirmação do pagamento;
   - filtros de "meus ingressos";
   - dados escapados no HTML dos e-mails.
3. **Front-end:**
   - todas as telas percorridas como público e como organizador;
   - a tela de avaliação, que não existia;
   - correção dos bugs e da responsividade;
   - páginas carregadas sob demanda.
4. **Regras novas e testes:**
   - reserva de 10 minutos;
   - edição travada depois da primeira venda;
   - complemento do endereço;
   - cortesias;
   - testes das regras de compra, estoque, pagamento, check-in, login e permissões;
   - lint limpo nos dois lados.
5. **Deploy:**
   - seed de demonstração;
   - início do evento liberado só a partir de 2 horas antes;
   - publicação no Render, na Vercel e no Neon.
6. **Visual:** fonte, paleta, tags e skeletons num padrão único em todas as telas.

## Autor
Feito por [Lucas Assmann](https://github.com/lucas-assmann).
