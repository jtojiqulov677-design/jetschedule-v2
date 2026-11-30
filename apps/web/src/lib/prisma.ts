import { Pool } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  let dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  // The Neon WebSocket adapter only works against Neon. Any other Postgres
  // (Supabase, local Docker, a VPS) uses Prisma's normal TCP connection.
  if (dbUrl.includes('.neon.tech')) {
    const pool = new Pool({ connectionString: dbUrl });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adapter = new PrismaNeon(pool as any);
    return new PrismaClient({ adapter });
  }

  // Supabase's transaction pooler (port 6543) is PgBouncer: Prisma has to be
  // told, otherwise queries fail with "prepared statement already exists".
  if (dbUrl.includes('pooler.supabase.com:6543') && !dbUrl.includes('pgbouncer=')) {
    dbUrl += (dbUrl.includes('?') ? '&' : '?') + 'pgbouncer=true';
  }
  return new PrismaClient({ datasourceUrl: dbUrl });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
