/** Accepts only same-site absolute paths, so redirects can't be pointed at other origins. */
export function safePath(value: unknown, fallback = "/designs"): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}
