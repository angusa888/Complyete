import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.DOCKER_BUILD === "1" && {output: "standalone" as const}),
  poweredByHeader: false,

  experimental: {
    serverActions: {
      allowedOrigins: ["admin.ese-llc.com"]
    },
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value:"DENY" },
          { key: "X-Content-Type-Options", value: "nosniff"},
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"},
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains"},
          {
            key: "Content-Security-Policy",
            value: "form-action 'self'; frame-ancestors 'none'",
          },

        ],
      },
    ];
  },
};

export default nextConfig;
