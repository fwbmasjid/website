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
  async redirects() {
    return [
      { source: "/about-us", destination: "/about", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/prayer-timing", destination: "/prayer-times", permanent: true },
      { source: "/salah-times", destination: "/prayer-times", permanent: true },
      { source: "/donations", destination: "/donate", permanent: true },
      { source: "/services", destination: "/events#services", permanent: true },
      { source: "/programs", destination: "/events#programs", permanent: true },
      { source: "/announcements", destination: "/#announcements", permanent: true },
      { source: "/leadership", destination: "/about#leadership", permanent: true },
      { source: "/board-members", destination: "/about#leadership", permanent: true },
      { source: "/tv", destination: "/display", permanent: true },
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
