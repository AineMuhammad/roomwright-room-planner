import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  // `prepare: false` keeps the client compatible with pooled (PgBouncer) connections such as Neon's.
  const client = postgres(url, { prepare: false, max: process.env.VERCEL ? 1 : 10 });
  return drizzle(client, { schema });
}

type Database = ReturnType<typeof createDb>;

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { roomwrightDb?: Database };

export function getDb(): Database {
  globalForDb.roomwrightDb ??= createDb();
  return globalForDb.roomwrightDb;
}
