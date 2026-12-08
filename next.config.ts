import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Turbopack config (default in Next.js 16): alias the optional `canvas` node module to an
  // empty shim so Konva's optional server-side canvas dep does not fail the build.
  turbopack: {
    resolveAlias: {
      canvas: path.resolve("./src/lib/canvas-empty.js"),
    },
  },
  // Webpack config retained for `next build --webpack` / CI environments that opt into Webpack.
  webpack: (config) => {
    const existing = Array.isArray(config.externals) ? config.externals : config.externals ? [config.externals] : [];
    config.externals = [...existing, { canvas: "canvas" }];
    return config;
  },
};

export default nextConfig;
