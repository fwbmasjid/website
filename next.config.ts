import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      { source: "/donate/:path*", headers: [
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.stripe.com https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com; frame-src https://*.stripe.com https://*.link.com https://www.googletagmanager.com; connect-src 'self' https://*.stripe.com https://*.link.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://ad.doubleclick.net https://*.google-analytics.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://*.stripe.com https://*.link.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://*.google-analytics.com; object-src 'none'; base-uri 'self'; form-action 'self' https://*.stripe.com; frame-ancestors 'none'" },
              ] },
      { source: "/fundraisers/:path*", headers: [
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.stripe.com https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com; frame-src https://*.stripe.com https://*.link.com https://www.googletagmanager.com; connect-src 'self' https://*.stripe.com https://*.link.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://ad.doubleclick.net https://*.google-analytics.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://*.stripe.com https://*.link.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://*.google-analytics.com; object-src 'none'; base-uri 'self'; form-action 'self' https://*.stripe.com; frame-ancestors 'none'" },
              ] },
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] },
      { source: "/:section(donate|fundraisers)/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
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
      { source: "/leadership", destination: "/about#leadership", permanent: true },
      { source: "/board-members", destination: "/board", permanent: true },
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
