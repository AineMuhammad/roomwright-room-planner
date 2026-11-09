/**
 * Applies the SQL migrations in ./drizzle.
 *   pnpm db:migrate        → DATABASE_URL
 *   pnpm db:test:migrate   → TEST_DATABASE_URL (must end in _test)
 */
import { loadEnv, testDatabaseUrl } from "./env";
import { runMigrations } from "./migrations";

loadEnv();
const url = process.argv.includes("--test") ? testDatabaseUrl() : process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
await runMigrations(url);
console.log(`Migrations applied to ${new URL(url).pathname.slice(1)}`);
