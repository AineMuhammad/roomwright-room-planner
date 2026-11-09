import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";
import { safePath } from "@/lib/safe-path";

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).toMatch(/^scrypt\$/);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "md5$abc")).toBe(false);
  });
});

describe("safePath", () => {
  it.each([
    ["/designs/1", "/designs/1"],
    ["https://evil.example", "/designs"],
    ["//evil.example", "/designs"],
    ["/\\evil.example", "/designs"],
    [undefined, "/designs"],
  ])("%s → %s", (input, expected) => {
    expect(safePath(input)).toBe(expected);
  });
});
