import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is missing');
}

let pool: pg.Pool;

try {
  // Безопасно разбираем URL соединения встроенным парсером Node.js
  const dbUrl = new URL(process.env.DATABASE_URL);

  pool = new pg.Pool({
    host: dbUrl.hostname,
    port: parseInt(dbUrl.port || '5432'),
    user: dbUrl.username,
    // Декодируем пароль от любых URL-символов (например, %40 в @)
    password: decodeURIComponent(dbUrl.password),
    database: dbUrl.pathname.slice(1),
    ssl: {
      rejectUnauthorized: false // Требуется для Neon
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
} catch (error) {
  console.error('❌ Failed to parse DATABASE_URL. Using fallback connection string.');
  pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
}

export const db = drizzle(pool, { schema });

export * from './schema';