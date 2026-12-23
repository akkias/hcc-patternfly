import type { NextConfig } from "next";

// Worst-case demo data is for development only: production builds swap in an empty stand-in.
const resolveAlias: Record<string, string> =
  process.env.NODE_ENV === "production" ? { "@a/data/fixtures/stress": "./src/v/a/data/fixtures/stress.prod.ts" } : {};

// STATIC_EXPORT=1 builds a static site into out/ (used for GitHub Pages); NEXT_PUBLIC_BASE_PATH sets its sub-path.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  experimental: { optimizePackageImports: ["iconoir-react"] },
  turbopack: { resolveAlias },
  ...(process.env.STATIC_EXPORT === "1" ? { output: "export", images: { unoptimized: true } } : {}),
  basePath,
};

export default nextConfig;
