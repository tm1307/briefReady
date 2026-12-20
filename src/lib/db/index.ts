import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { getEnv } from '@/lib/env';
import * as schema from './schema';

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let cachedDb: DbInstance | null = null;

export function getDb(): DbInstance {
  if (cachedDb) return cachedDb;
  const { DATABASE_URL } = getEnv();
  const sql = neon(DATABASE_URL);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}
