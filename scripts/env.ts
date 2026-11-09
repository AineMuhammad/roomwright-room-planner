/** Loads .env for standalone scripts; Next.js and CI provide variables themselves. */
export function loadEnv() {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env file: rely on the environment.
  }
}

/**
 * Returns TEST_DATABASE_URL, refusing anything whose database name doesn't end
 * in `_test` so test runs can never truncate a real database.
 */
export function testDatabaseUrl(): string {
  loadEnv();
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set (see .env.example).");
  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to use "${name}" as a test database: its name must end in "_test".`);
  }
  return url;
}
