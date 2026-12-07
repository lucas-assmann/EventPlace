import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from 'generated/prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    const adapter = new PrismaPg(pool);
    // A senha nunca sai nas consultas de usuário. Quem precisa dela
    // (login e troca de senha) pede com `omit: { password: false }`.
    super({ adapter, omit: { user: { password: true } } });
    this.pool = pool;
  }

  // Fecha as conexões quando a aplicação encerra. Sem isso, o pool fica
  // aberto e segura o processo (os testes de ponta a ponta não terminavam).
  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool.end();
  }
}
