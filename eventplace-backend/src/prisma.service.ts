import { Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from 'generated/prisma/client';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    const adapter = new PrismaPg(pool);
    // A senha nunca sai nas consultas de usuario. Quem precisa dela
    // (login e troca de senha) pede com `omit: { password: false }`.
    super({ adapter, omit: { user: { password: true } } });
  }
}
