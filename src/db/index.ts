import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type GlobalWithPool = typeof globalThis & {
  __jarvisPostgresqlPool?: Pool;
};

const globalForDb = globalThis as GlobalWithPool;

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");

  const pool =
    globalForDb.__jarvisPostgresqlPool ??
    new Pool({ connectionString: databaseUrl });
  globalForDb.__jarvisPostgresqlPool = pool;

  return drizzle(pool);
}
