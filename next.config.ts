import type { NextConfig } from "next";
import { internalRouteRedirects, publicRouteRewrites } from "./src/lib/routes";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  agentRules: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return publicRouteRewrites;
  },
  async redirects() {
    return internalRouteRedirects;
  },
};

export default nextConfig;
