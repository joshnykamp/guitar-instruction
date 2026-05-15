import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    config.externals = [...(config.externals as string[] || []), { canvas: "canvas" }];
    return config;
  },
};

export default nextConfig;
