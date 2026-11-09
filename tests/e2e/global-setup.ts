import { testDatabaseUrl } from "../../scripts/env";
import { resetTestDatabase, runMigrations } from "../../scripts/migrations";

export default async function globalSetup() {
  const url = testDatabaseUrl();
  await runMigrations(url);
  await resetTestDatabase(url);
}
