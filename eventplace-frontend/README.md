# EventPlace: front-end

A aplicação web do [EventPlace](../README.md), feita em React com TypeScript.

**No ar:** https://eventplace-theta.vercel.app

![Página inicial no desktop](../docs/capturas/home-desktop.png)

## Tecnologias
- **React 19**, **TypeScript** e **Vite**;
- **React Router**, com as páginas carregadas sob demanda;
- **Tailwind CSS 4** e componentes do **shadcn/ui** (Radix), com a fonte Geist;
- **React Hook Form** e **Zod** nos formulários;
- **Axios** para falar com a [API](../eventplace-backend/README.md);
- **date-fns** nas datas e **lucide-react** nos ícones;
- **Vitest** nos testes, e **ESLint**.

## Como rodar
A API precisa estar rodando. O [README do back-end](../eventplace-backend/README.md) explica como.

```bash
npm install
cp .env.example .env   # VITE_API_URL="http://localhost:3000"
npm run dev            # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o site em modo de desenvolvimento. |
| `npm run build` | Confere os tipos e gera a versão de produção em `dist/`. |
| `npm run preview` | Serve o build localmente. |
| `npm test` | Roda os testes. |
| `npm run lint` | Roda o ESLint. |

## Telas
- **Visitante:** login e cadastro em três etapas: dados pessoais, endereço pelo CEP e senha.
- **Público:**
  - página inicial com os eventos em destaque;
  - todos os eventos, com busca, filtros e ordem;
  - eventos na sua cidade;
  - página do evento, com line-up, avaliações e a compra dos ingressos;
  - pagamento com o QR Code do Pix simulado e o prazo da reserva;
  - meus ingressos, com o código de entrada e filtros;
  - perfil, edição do perfil e troca de senha.
- **Organizador:**
  - criação e edição de eventos;
  - meus eventos, com os números de cada um e as ações de cada etapa: iniciar, check-in, quem entrou, editar e finalizar;
  - check-in pelo código de entrada e a lista de quem entrou;
  - cortesias, na página do próprio evento.

O site funciona no desktop, no tablet e no celular. Cada lista tem estado de carregamento, com skeleton no formato da tela, e estado de vazio. As mensagens de erro da API aparecem na própria tela.

## Organização
```
src/
├── pages/       # uma pasta por tela
├── components/  # cabeçalho, card do evento, ingresso, tags, skeletons...
│   └── ui/      # componentes do shadcn/ui
├── context/     # login e dados de quem está logado
├── schema/      # validação dos formulários com Zod
├── lib/         # Axios, erros da API, status do evento, formatação de preço e telefone
└── interface/   # tipos das respostas da API
```

## Deploy
O site está na Vercel, com a pasta raiz `eventplace-frontend` e o preset Vite. O arquivo [`vercel.json`](vercel.json) manda todas as rotas para o `index.html`. A variável `VITE_API_URL` aponta para a API no Render. Como ela entra no build, mudar o valor exige um deploy novo.
