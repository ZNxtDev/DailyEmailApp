import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root — there are sibling lockfiles higher up the tree
  // (this project lives inside a larger repo), which Turbopack would otherwise
  // infer incorrectly.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
