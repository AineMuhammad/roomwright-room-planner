import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A separate output folder lets the e2e server build while `next dev` is running.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  poweredByHeader: false,
};

export default nextConfig;
