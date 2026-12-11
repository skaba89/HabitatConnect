import type { NextConfig } from "next";

const apiUpstream =
  process.env.API_UPSTREAM_URL?.replace(/\/$/, "") || "http://127.0.0.1:8765";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUpstream}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${apiUpstream}/health`,
      },
    ];
  },
};

export default nextConfig;
