import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Handled in config (not `redirect()` in a page) so dev instant-navigation validation of "/" isn't aborted by NEXT_REDIRECT.
  async redirects() {
    return [{ source: "/", destination: "/pacing", permanent: false }];
  },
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
