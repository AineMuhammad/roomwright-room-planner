import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../scripts/env";

// Point the app's lazy DB client at the guarded test database before first use.
process.env.DATABASE_URL = testDatabaseUrl();

const { getDb } = await import("@/db/client");
const repo = await import("@/db/designs");
const { users } = await import("@/db/schema");
const { sampleApartment } = await import("@/lib/plan/samples");

let alice = "";
let bob = "";

beforeAll(async () => {
  const [a, b] = await getDb()
    .insert(users)
    .values([
      { name: "Alice", email: `alice-${crypto.randomUUID()}@test.dev` },
      { name: "Bob", email: `bob-${crypto.randomUUID()}@test.dev` },
    ])
    .returning();
  alice = a!.id;
  bob = b!.id;
});

afterAll(async () => {
  const client = (getDb() as unknown as { $client: { end: () => Promise<void> } }).$client;
  await client.end();
});

describe("designs repository", () => {
  it("creates, lists and updates designs for their owner only", async () => {
    const design = await repo.createDesign(alice, "Flat", sampleApartment());
    expect((await repo.listDesigns(alice)).map((d) => d.id)).toContain(design.id);
    expect(await repo.listDesigns(bob)).toHaveLength(0);
    expect(await repo.getOwnedDesign(design.id, bob)).toBeNull();
    expect(await repo.updateDesign(design.id, bob, { name: "Hijacked" })).toBeNull();
    const updated = await repo.updateDesign(design.id, alice, { name: "Renamed", unit: "imperial" });
    expect(updated?.updatedAt.getTime()).toBeGreaterThanOrEqual(design.updatedAt.getTime());
    expect((await repo.getOwnedDesign(design.id, alice))?.name).toBe("Renamed");
  });

  it("round-trips the plan JSON", async () => {
    const plan = sampleApartment();
    const design = await repo.createDesign(alice, "JSON", plan);
    expect((await repo.getOwnedDesign(design.id, alice))?.plan).toEqual(plan);
  });

  it("turns share links on and off, keeping the token stable while on", async () => {
    const design = await repo.createDesign(alice, "Shared", sampleApartment());
    const token = await repo.setSharing(design.id, alice, true);
    expect(token).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(await repo.setSharing(design.id, alice, true)).toBe(token);
    expect((await repo.getSharedDesign(token!))?.id).toBe(design.id);
    expect(await repo.setSharing(design.id, bob, true)).toBeUndefined();
    expect(await repo.setSharing(design.id, alice, false)).toBeNull();
    expect(await repo.getSharedDesign(token!)).toBeNull();
  });

  it("duplicates and deletes", async () => {
    const design = await repo.createDesign(alice, "Original", sampleApartment());
    const copy = await repo.duplicateDesign(design.id, alice);
    expect(copy?.name).toBe("Original (copy)");
    expect(await repo.duplicateDesign(design.id, bob)).toBeNull();
    expect(await repo.deleteDesign(design.id, bob)).toBe(false);
    expect(await repo.deleteDesign(design.id, alice)).toBe(true);
    expect(await repo.getOwnedDesign(design.id, alice)).toBeNull();
  });
});

describe("test database guard", () => {
  it("refuses databases whose name doesn't end in _test", () => {
    const original = process.env.TEST_DATABASE_URL;
    process.env.TEST_DATABASE_URL = "postgres://u:p@localhost:5432/production";
    try {
      expect(() => testDatabaseUrl()).toThrow(/Refusing/);
    } finally {
      process.env.TEST_DATABASE_URL = original;
    }
  });
});
