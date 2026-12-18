import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      {
        // Never let an uploaded file be interpreted as anything but its declared type.
        source: "/uploads/:path*",
        headers: [{ key: "X-Content-Type-Options", value: "nosniff" }],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      // Photos uploaded after the last deploy aren't in /public yet — serve
      // them from storage until the next build includes them.
      fallback: [{ source: "/uploads/:name", destination: "/api/media/:name" }],
    };
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.fwbmasjid.org" },
    ],
  },
};

export default nextConfig;
