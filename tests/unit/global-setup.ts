import { testDatabaseUrl } from "../../scripts/env";
import { resetTestDatabase, runMigrations } from "../../scripts/migrations";

/** Prepares the guarded test database used by the repository tests. */
export default async function setup() {
  const url = testDatabaseUrl();
  await runMigrations(url);
  await resetTestDatabase(url);
}
