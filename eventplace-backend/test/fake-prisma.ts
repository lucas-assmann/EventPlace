// Prisma simulado para os testes de unidade: cada método de cada tabela é
// um jest.fn(), e a transação roda a função com o próprio simulado.
type Method =
  | 'findUnique'
  | 'findUniqueOrThrow'
  | 'findFirst'
  | 'findMany'
  | 'count'
  | 'create'
  | 'update'
  | 'updateMany'
  | 'delete'
  | 'deleteMany'
  | 'aggregate';

const methods: Method[] = [
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findMany',
  'count',
  'create',
  'update',
  'updateMany',
  'delete',
  'deleteMany',
  'aggregate',
];

type Table = Record<Method, jest.Mock>;

function table(): Table {
  const result = {} as Table;
  for (const method of methods) result[method] = jest.fn();
  return result;
}

export function fakePrisma() {
  const prisma = {
    user: table(),
    event: table(),
    ticket: table(),
    ticketType: table(),
    rating: table(),
    sessionList: table(),
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => unknown) =>
    fn(prisma),
  );
  // Sem reservas vencidas, a não ser que o teste diga o contrário.
  prisma.ticket.findMany.mockResolvedValue([]);
  return prisma;
}

export type FakePrisma = ReturnType<typeof fakePrisma>;
