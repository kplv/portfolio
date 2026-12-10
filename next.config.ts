import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";
import { withDialKit } from "dialkit/next";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["motion/react"],
  },
  images: {
    qualities: [75, 90],
  },
};

// withDialKit: only with the dev server, a helper that lets the DialKit panel's
// Save changes write tuned values into the source; a build is left as it is
export default withDialKit(withBundleAnalyzer(nextConfig));
