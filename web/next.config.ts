import type { NextConfig } from "next";

// The mock API (fixtures in src/mocks) is a development aid only. Refuse to build or
// start a production server with it switched on, so it can never answer real users.
if (process.env.RESOLVE_MOCK_API === "1" && process.env.NODE_ENV === "production") {
  throw new Error(
    "RESOLVE_MOCK_API=1 is development-only and cannot be used when NODE_ENV=production. Unset it and point API_URL at the Laravel API.",
  );
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
