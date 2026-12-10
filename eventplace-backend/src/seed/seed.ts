// Seed de demonstração: `npm run seed`.
//
// Apaga e recria só os dados de demonstração (contas com e-mail
// @eventplace.demo e tudo o que pertence a elas). Pode rodar quantas vezes
// for preciso; as datas são relativas ao momento em que ele roda, então
// rodar de novo também "renova" a demonstração.
import { existsSync } from 'fs';
import { randomBytes } from 'crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from 'generated/prisma/client';
import { generateEntryCode } from 'src/utils/entry-code.utils';
import { hashPassword } from 'src/utils/hash.password';
import { DEMO_EMAIL_DOMAIN, DEMO_PASSWORD } from './demo-accounts';

// Local, as variáveis vêm do .env; no Render, do próprio serviço.
if (existsSync('.env')) process.loadEnvFile('.env');

// Banners servidos pelo front (eventplace-frontend/public/demo), com os
// créditos em CREDITOS.md na mesma pasta.
const BANNERS: Record<string, string> = {
  'Feira Gastronômica de Verão': '/demo/feira.jpg',
  'Festival Indie no Parque': '/demo/indie.jpg',
  'Sunset Eletrônico': '/demo/sunset.jpg',
  'Stand-up na Praça': '/demo/standup.jpg',
  'Rock no Centro': '/demo/rock.jpg',
  'Festival de Teatro de Rua': '/demo/teatro.jpg',
  'Sarau ao Entardecer': '/demo/sarau.jpg',
};

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();
const at = (offset: number) => new Date(now + offset);

// Endereços conferidos no ViaCEP em 2026-12-09; os números são fictícios.
const addresses = {
  paulista: {
    cep: '01310100',
    state: 'São Paulo',
    city: 'São Paulo',
    street: 'Avenida Paulista',
    neighborhood: 'Bela Vista',
  },
  ibirapuera: {
    cep: '04094050',
    state: 'São Paulo',
    city: 'São Paulo',
    street: 'Avenida Pedro Álvares Cabral',
    neighborhood: 'Parque Ibirapuera',
  },
  aguaBranca: {
    cep: '05001200',
    state: 'São Paulo',
    city: 'São Paulo',
    street: 'Avenida Francisco Matarazzo',
    neighborhood: 'Água Branca',
  },
  rio: {
    cep: '20031050',
    state: 'Rio de Janeiro',
    city: 'Rio de Janeiro',
    street: 'Praça Floriano',
    neighborhood: 'Centro',
  },
  bh: {
    cep: '30130010',
    state: 'Minas Gerais',
    city: 'Belo Horizonte',
    street: 'Praça Sete de Setembro',
    neighborhood: 'Centro',
  },
  curitiba: {
    cep: '80010000',
    state: 'Paraná',
    city: 'Curitiba',
    street: 'Rua José Loureiro',
    neighborhood: 'Centro',
  },
  portoAlegre: {
    cep: '90010000',
    state: 'Rio Grande do Sul',
    city: 'Porto Alegre',
    street: 'Rua Siqueira Campos',
    neighborhood: 'Centro Histórico',
  },
};
type Address = (typeof addresses)[keyof typeof addresses];

const email = (local: string) => `${local}@${DEMO_EMAIL_DOMAIN}`;
const yearsAgo = (years: number) => at(-years * 365.25 * DAY);

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    // Limpeza: a cascata leva eventos, ingressos, avaliações e sessões.
    const removed = await prisma.user.deleteMany({
      where: { email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` } },
    });

    const demoHash = await hashPassword(DEMO_PASSWORD);
    // As contas de apoio (artistas, avaliadores) não são para entrar: a
    // senha é aleatória e não fica guardada.
    const randomHash = () => hashPassword(randomBytes(24).toString('hex'));

    let phone = 0;
    const createUser = async (data: {
      name: string;
      username: string;
      email: string;
      password: string;
      address: Address;
      birthYears?: number;
    }) =>
      prisma.user.create({
        data: {
          name: data.name,
          username: data.username,
          email: data.email,
          password: data.password,
          birthDate: yearsAgo(data.birthYears ?? 28),
          age: 'ADULT',
          cep: data.address.cep,
          // Celulares fictícios em sequência, só para a demonstração.
          cellphone: `1190000${String(++phone).padStart(4, '0')}`,
          isVerified: true,
          localization: {
            create: {
              state: data.address.state,
              city: data.address.city,
              street: data.address.street,
              number: String(100 + phone),
              neighborhood: data.address.neighborhood,
            },
          },
        },
      });

    // Contas de entrada, com a senha pública do README.
    const organizer = await createUser({
      name: 'Organizador Demo',
      username: 'organizador',
      email: email('organizador'),
      password: demoHash,
      address: addresses.paulista,
    });
    const client = await createUser({
      name: 'Cliente Demo',
      username: 'cliente',
      email: email('cliente'),
      password: demoHash,
      address: addresses.ibirapuera,
      birthYears: 25,
    });

    // Contas de apoio.
    const otherOrganizer = await createUser({
      name: 'Coletivo Sonora',
      username: 'coletivo_sonora',
      email: email('coletivo'),
      password: await randomHash(),
      address: addresses.rio,
    });
    const artists = await Promise.all(
      [
        ['DJ Lúmen', 'dj_lumen'],
        ['Banda Maré Alta', 'banda_mare'],
        ['Trio Aurora', 'trio_aurora'],
        ['Clara Vento', 'clara_vento'],
      ].map(async ([name, username]) =>
        createUser({
          name,
          username,
          email: email(username),
          password: await randomHash(),
          address: addresses.aguaBranca,
        }),
      ),
    );
    const raters = await Promise.all(
      [
        ['Bruno Lima', 'bruno_lima'],
        ['Júlia Rocha', 'julia_rocha'],
        ['Rafael Souza', 'rafael_souza'],
      ].map(async ([name, username]) =>
        createUser({
          name,
          username,
          email: email(username),
          password: await randomHash(),
          address: addresses.paulista,
        }),
      ),
    );

    // Cria o evento com os tipos de ingresso. `issued` diz quantos ingressos
    // de cada tipo serão emitidos abaixo, para o estoque já sair descontado.
    const createEvent = async (data: {
      title: string;
      description: string;
      owner: string;
      address: Address;
      number: string;
      date: Date;
      endAt: Date;
      status?: 'WILL_HAPPEN' | 'ONGOING' | 'FINISHED';
      finishedAt?: Date;
      adult?: boolean;
      capacity: number;
      types: {
        name: string;
        price: number;
        quantity: number;
        issued?: number;
      }[];
      artistIds?: string[];
    }) =>
      prisma.event.create({
        data: {
          title: data.title,
          description: data.description,
          banner: BANNERS[data.title],
          userId: data.owner,
          cep: data.address.cep,
          cellphone: '11900009999',
          date: data.date,
          endAt: data.endAt,
          status: data.status ?? 'WILL_HAPPEN',
          finishedAt: data.finishedAt,
          appropriate_age: data.adult ? 'ADULT' : 'EVERYONE',
          max_person_quantity: data.capacity,
          localization: {
            create: {
              state: data.address.state,
              city: data.address.city,
              street: data.address.street,
              number: data.number,
              neighborhood: data.address.neighborhood,
            },
          },
          ticketType: {
            create: data.types.map((type) => ({
              name: type.name,
              price: type.price,
              quantity: type.quantity - (type.issued ?? 0),
            })),
          },
          artists: data.artistIds
            ? {
                create: data.artistIds.map((id) => ({
                  artist: { connect: { id } },
                })),
              }
            : undefined,
        },
        include: { ticketType: { orderBy: { price: 'asc' } } },
      });

    // Em andamento: uma feira longa, para a demonstração não vencer logo.
    const fair = await createEvent({
      title: 'Feira Gastronômica de Verão',
      description:
        'Quatro semanas de comida de rua, cervejarias artesanais e música ao vivo nos fins de semana. Evento fictício de demonstração do EventPlace.',
      owner: organizer.id,
      address: addresses.aguaBranca,
      number: '1705',
      date: at(-2 * DAY),
      endAt: at(40 * DAY),
      status: 'ONGOING',
      capacity: 300,
      types: [
        { name: 'Entrada', price: 30, quantity: 200, issued: 2 },
        { name: 'Passaporte da temporada', price: 120, quantity: 100 },
      ],
      artistIds: [artists[3].id],
    });

    const indie = await createEvent({
      title: 'Festival Indie no Parque',
      description:
        'Um dia inteiro de bandas independentes ao ar livre, com área de food trucks. Evento fictício de demonstração do EventPlace.',
      owner: organizer.id,
      address: addresses.ibirapuera,
      number: '1500',
      date: at(18 * DAY + 14 * HOUR),
      endAt: at(18 * DAY + 23 * HOUR),
      adult: true,
      capacity: 500,
      types: [
        { name: 'Pista', price: 90, quantity: 400, issued: 2 },
        { name: 'VIP', price: 220, quantity: 100 },
      ],
      artistIds: [artists[1].id, artists[2].id],
    });

    const sunset = await createEvent({
      title: 'Sunset Eletrônico',
      description:
        'Pôr do sol com DJs na Paulista. Já aconteceu: veja as avaliações de quem foi. Evento fictício de demonstração do EventPlace.',
      owner: organizer.id,
      address: addresses.paulista,
      number: '900',
      date: at(-12 * DAY),
      endAt: at(-12 * DAY + 6 * HOUR),
      status: 'FINISHED',
      finishedAt: at(-12 * DAY + 6 * HOUR),
      adult: true,
      capacity: 200,
      types: [{ name: 'Pista', price: 60, quantity: 200, issued: 4 }],
      artistIds: [artists[0].id],
    });

    const standup = await createEvent({
      title: 'Stand-up na Praça',
      description:
        'Noite de comédia com quatro humoristas convidados. Evento fictício de demonstração do EventPlace.',
      owner: otherOrganizer.id,
      address: addresses.rio,
      number: '30',
      date: at(7 * DAY + 20 * HOUR),
      endAt: at(7 * DAY + 23 * HOUR),
      capacity: 150,
      types: [
        { name: 'Plateia', price: 50, quantity: 120, issued: 1 },
        { name: 'Mesa frontal', price: 110, quantity: 30 },
      ],
    });

    await createEvent({
      title: 'Rock no Centro',
      description:
        'Três bandas de rock autoral num palco montado na praça. Evento fictício de demonstração do EventPlace.',
      owner: otherOrganizer.id,
      address: addresses.bh,
      number: '1',
      date: at(32 * DAY + 19 * HOUR),
      endAt: at(32 * DAY + 23 * HOUR),
      adult: true,
      capacity: 800,
      types: [
        { name: 'Pista', price: 70, quantity: 700 },
        { name: 'Camarote', price: 180, quantity: 100 },
      ],
      artistIds: [artists[1].id],
    });

    await createEvent({
      title: 'Festival de Teatro de Rua',
      description:
        'Espetáculos gratuitos e oficinas para toda a família durante um fim de semana. Evento fictício de demonstração do EventPlace.',
      owner: otherOrganizer.id,
      address: addresses.curitiba,
      number: '250',
      date: at(55 * DAY + 10 * HOUR),
      endAt: at(56 * DAY + 18 * HOUR),
      capacity: 1000,
      types: [{ name: 'Oficina', price: 25, quantity: 1000 }],
    });

    await createEvent({
      title: 'Sarau ao Entardecer',
      description:
        'Poesia, música acústica e microfone aberto. Evento fictício de demonstração do EventPlace.',
      owner: otherOrganizer.id,
      address: addresses.portoAlegre,
      number: '480',
      date: at(12 * DAY + 18 * HOUR),
      endAt: at(12 * DAY + 22 * HOUR),
      capacity: 80,
      types: [{ name: 'Entrada', price: 20, quantity: 80 }],
      artistIds: [artists[3].id],
    });

    // Ingressos. Nenhum pendente: a reserva de 10 minutos venceria logo.
    const ticket = (
      userId: string,
      ticketTypeId: string,
      createdAt: Date,
      entry?: Date,
      courtesy?: string,
    ) =>
      prisma.ticket.create({
        data: {
          userId,
          ticketTypeId,
          entryCode: generateEntryCode(),
          status: 'CONFIRMED',
          createdAt,
          entryStatus: entry ? 'ENTERED' : 'NOT_ENTERED',
          checkedInAt: entry,
          isCourtesy: Boolean(courtesy),
          guestName: courtesy,
        },
      });

    // Feira: o cliente já entrou com um e tem outro para testar o check-in.
    await ticket(
      client.id,
      fair.ticketType[0].id,
      at(-3 * DAY),
      at(-2 * DAY + 3 * HOUR),
    );
    await ticket(client.id, fair.ticketType[0].id, at(-HOUR));
    // Festival indie: uma compra do cliente e uma cortesia do organizador.
    await ticket(client.id, indie.ticketType[0].id, at(-5 * DAY));
    await ticket(
      organizer.id,
      indie.ticketType[0].id,
      at(-DAY),
      undefined,
      'Convidada da banda',
    );
    // Stand-up, de outro organizador.
    await ticket(client.id, standup.ticketType[0].id, at(-2 * DAY));

    // Sunset: quem foi entrou e avaliou.
    const sunsetType = sunset.ticketType[0].id;
    const reviews: [string, number, string][] = [
      [
        client.id,
        5,
        'Som impecável e o pôr do sol fez o resto. Volto na próxima!',
      ],
      [raters[0].id, 4, 'Muito bom, só a fila do bar que demorou.'],
      [raters[1].id, 5, 'Organização nota 10, entrada rápida pelo código.'],
      [raters[2].id, 4, 'Ótimo line-up. Faltou um pouco de sombra no começo.'],
    ];
    for (const [userId, stars, comment] of reviews) {
      await ticket(userId, sunsetType, at(-20 * DAY), at(-12 * DAY + HOUR));
      await prisma.rating.create({
        data: {
          userId,
          eventId: sunset.id,
          stars,
          comment,
          createdAt: at(-11 * DAY),
        },
      });
    }

    // Nota do organizador: média das avaliações dos eventos dele.
    const { _avg } = await prisma.rating.aggregate({
      where: { event: { userId: organizer.id } },
      _avg: { stars: true },
    });
    await prisma.user.update({
      where: { id: organizer.id },
      data: { rating: _avg.stars ?? 0 },
    });

    const [users, events, tickets, ratings] = await Promise.all([
      prisma.user.count({
        where: { email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` } },
      }),
      prisma.event.count(),
      prisma.ticket.count(),
      prisma.rating.count(),
    ]);
    console.log(
      `Seed concluído: ${removed.count} contas demo antigas apagadas; ` +
        `${users} contas demo, ${events} eventos, ${tickets} ingressos e ${ratings} avaliações no banco.`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
