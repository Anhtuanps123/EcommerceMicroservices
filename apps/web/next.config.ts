import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker: chỉ copy .next/standalone (server.js + node_modules tối thiểu); root = monorepo để trace @ecommerce/shared
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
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
};

export default nextConfig;
