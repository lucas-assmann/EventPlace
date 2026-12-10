# EventPlace: back-end

A API REST do [EventPlace](../README.md). Ela cuida de:
- contas e login;
- eventos e ingressos;
- pagamento simulado com Pix;
- check-in, cortesias e avaliações.

**No ar:** https://eventplace-api.onrender.com

## Tecnologias
- **Node.js 24**, **NestJS 11** e **TypeScript**;
- **Prisma 7** com **PostgreSQL**, no Neon;
- **JWT** para o login, com lista de sessões no banco, e **Argon2** para as senhas;
- **class-validator** na validação das entradas;
- **QR Code** no pagamento e **Nodemailer** nos e-mails;
- **@nestjs/schedule** para limpar as sessões vencidas a cada hora;
- **ViaCEP** para preencher o endereço pelo CEP;
- **Jest** nos testes, e **ESLint**.

## Como rodar
Você precisa de um banco PostgreSQL. Um banco gratuito do [Neon](https://neon.tech) serve.

```bash
npm install
cp .env.example .env
npx prisma migrate deploy   # cria as tabelas
npm run seed                # eventos, ingressos e as contas de demonstração
npm run start:dev           # http://localhost:3000
```

O seed apaga as contas `@eventplace.demo` antigas, com os eventos e ingressos delas, e cria tudo de novo. As outras contas do banco não são tocadas.

### Variáveis de ambiente
| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Endereço do banco PostgreSQL. A API não sobe sem ela. |
| `JWT_SECRET` | Segredo dos tokens de login. A API não sobe sem ele. Para gerar um: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `API_FRONTEND_URL` | Endereço do front-end. A API usa no CORS e nos links dos e-mails e do QR Code. |
| `PORT` | Porta da API. O padrão é `3000`. O Render define a dele. |
| `EMAIL_VERIFICATION` | Com `off`, o cadastro já nasce confirmado. É o modo da demonstração publicada, que não envia e-mails. |
| `GMAIL_USER` e `GMAIL_APP_PASSWORD` | Envio de e-mail pelo Gmail, com senha de app. Sem elas, o conteúdo dos e-mails aparece no console. |
| `DATABASE_URL_TEST` | Banco usado só pelo teste de ponta a ponta. O teste apaga os dados desse banco. |

## Scripts
| Comando | O que faz |
|---|---|
| `npm run start:dev` | Sobe a API com recarga automática. |
| `npm run build` | Gera o cliente do Prisma e compila para `dist/`. |
| `npm run start:prod` | Sobe a versão compilada. |
| `npm run start:deploy` | Aplica as migrations e sobe a versão compilada. É o comando do Render. |
| `npm run seed` | Recria os dados de demonstração. |
| `npm test` | Roda os testes de unidade, sem banco. |
| `npm run test:e2e` | Roda o teste de ponta a ponta, no banco de `DATABASE_URL_TEST`. |
| `npm run lint` | Roda o ESLint. |

## Rotas
Todas as rotas, exceto as marcadas como públicas, pedem o token no cabeçalho `Authorization: Bearer <token>`.

### Contas e login
| Método e rota | Quem | O que faz |
|---|---|---|
| `POST /user` | público | Cria uma conta, com endereço. |
| `GET /user/verify` e `GET /user/verify-status` | público | Confirmam o e-mail do cadastro e informam se ele já foi confirmado. |
| `POST /auth/login` | público | Faz o login e devolve o token. |
| `POST /auth/logout` | logado | Encerra a sessão. |
| `GET /user` e `PATCH /user` | logado | Mostram e editam o perfil. |
| `PUT /user/password` | logado | Troca a senha, com a senha atual. |
| `PUT /user/email` | logado | Pede a troca do e-mail, com a senha atual. A troca só vale depois da confirmação no e-mail novo. |
| `DELETE /user` | logado | Exclui a conta. |
| `GET /user/search?query=` | logado | Busca pessoas para o line-up de um evento. |

### Eventos
| Método e rota | Quem | O que faz |
|---|---|---|
| `GET /event` | logado | Lista os eventos. Aceita a busca `q`, os filtros `status` e `age` e a ordem `sort`. |
| `GET /event/:id` | logado | Mostra um evento, com os tipos de ingresso e o line-up. |
| `GET /event/my` | logado | Lista os eventos criados por quem está logado. |
| `POST /event` | logado | Cria um evento. |
| `PATCH /event/:id` | organizador | Edita o evento. Depois da primeira venda, o título, a data, o término, o endereço, a classificação e a lotação ficam travados. |
| `PATCH /event/:id/start` e `PATCH /event/:id/finish` | organizador | Iniciam e finalizam o evento. O início só é liberado a partir de 2 horas antes do horário. |
| `DELETE /event/:id` | organizador | Exclui o evento, se ele ainda não tiver vendas. |

### Ingressos, pagamento e check-in
| Método e rota | Quem | O que faz |
|---|---|---|
| `POST /ticket` | logado | Compra ingressos de um ou mais tipos. Eles ficam reservados por 10 minutos, esperando o pagamento. O organizador não compra do próprio evento. |
| `GET /ticket/my` | logado | Lista os ingressos de quem está logado. Aceita a busca `q` e os filtros `status` (pagamento) e `entryStatus` (uso). |
| `GET /ticket/:id` | dono do ingresso | Mostra um ingresso. |
| `GET /ticket/qrcode/generate/:ticketId` | dono do ingresso | Gera o QR Code do Pix simulado, com o prazo da reserva. |
| `GET /ticket/payment/confirm?code=` | dono do ingresso | Confirma o pagamento. É o link que o QR Code abre. |
| `GET /ticket/checkin/:code` e `POST /ticket/checkin/preview` | organizador | Consultam um ingresso pelo código de entrada, sem liberar a entrada. |
| `POST /ticket/checkin` | organizador | Libera a entrada. O ingresso precisa estar pago e sem uso. |
| `GET /ticket/checkin/event/:eventId` | organizador | Lista quem já entrou. |
| `POST /ticket/courtesy`, `GET /ticket/courtesy/event/:eventId` e `DELETE /ticket/courtesy/:id` | organizador | Reservam, listam e cancelam cortesias. A cortesia desconta do estoque. |

### Avaliações
| Método e rota | Quem | O que faz |
|---|---|---|
| `GET /rating/can-rate/:eventId` | logado | Diz se quem está logado pode avaliar o evento: precisa ter entrado nele e estar nas 24 horas depois do fim. |
| `POST /rating` | logado | Grava a nota. A nota do organizador passa a ser a média das avaliações dos eventos dele. |
| `GET /rating/event/:eventId` | logado | Lista as avaliações de um evento. |

Os erros voltam sempre no mesmo formato, `{ message, error }`, com o código HTTP certo. Exemplos: 401 sem login, 403 sem permissão, 404 para o que não existe e 422 para uma regra violada, como `EVENT_TOO_EARLY`.

## Contas de demonstração
O seed cria contas com o domínio `@eventplace.demo` e a senha `demo1234`, entre elas `cliente@eventplace.demo` e `organizador@eventplace.demo`. Nessas contas não dá para trocar a senha nem o e-mail, nem excluir a conta. Assim um visitante não estraga a demonstração para os próximos.

## Organização
```
src/
├── auth/      # login, logout, guarda do JWT e limpeza das sessões
├── user/      # cadastro, perfil, senha, e-mail e busca de pessoas
├── event/     # eventos, line-up, início e fim
├── ticket/    # compra, reserva, pagamento, check-in e cortesias
├── rating/    # avaliações e nota do organizador
├── errors/    # erros da API e filtro dos erros do Prisma
├── config/    # validação das variáveis de ambiente
├── utils/     # e-mail, QR Code, CEP, senha, código de entrada...
└── seed/      # dados e contas de demonstração
prisma/        # schema e migrations
test/          # teste de ponta a ponta
```

## Deploy
A API está no Render, no plano gratuito, com a pasta raiz `eventplace-backend`:
- build: `npm ci --include=dev && npm run build`. O CLI do Prisma está nas dependências de desenvolvimento;
- início: `npm run start:deploy`;
- variáveis: `DATABASE_URL`, `JWT_SECRET`, `API_FRONTEND_URL` e `EMAIL_VERIFICATION=off`.

O plano gratuito dorme depois de um tempo sem uso, e o primeiro acesso depois disso pode levar uns 50 segundos.
