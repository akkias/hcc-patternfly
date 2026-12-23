import type { NextConfig } from "next";

// Worst-case demo data is for development only: production builds swap in an empty stand-in.
const resolveAlias: Record<string, string> =
  process.env.NODE_ENV === "production" ? { "@a/data/fixtures/stress": "./src/v/a/data/fixtures/stress.prod.ts" } : {};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  experimental: { optimizePackageImports: ["iconoir-react"] },
  turbopack: { resolveAlias },
};

export default nextConfig;
