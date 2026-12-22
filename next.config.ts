import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      [
        "script-src 'self' 'unsafe-inline'",
        isDevelopment ? "'unsafe-eval'" : "",
        "https://va.vercel-scripts.com https://vitals.vercel-insights.com https://unpkg.com https://cdn.jsdelivr.net https://esm.sh https://*.daily.co",
      ].filter(Boolean).join(" "),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://i.ytimg.com https://images.unsplash.com https://upload.wikimedia.org https://assets.science.nasa.gov https://ctrl-love-media.floot.app",
      "font-src 'self' data:",
      "connect-src 'self' https://api.openai.com https://api.notion.com https://api.vapi.ai wss://api.vapi.ai https://*.daily.co wss://*.daily.co https://va.vercel-scripts.com https://vitals.vercel-insights.com https://*.vercel-insights.com",
      "frame-src 'self' https://daily.co https://*.daily.co",
      "media-src 'self' blob: data: https://dnznrvs05pmza.cloudfront.net https://ctrl-love-media.floot.app",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      isDevelopment ? "" : "frame-ancestors 'none'",
      "worker-src 'self' blob: https://*.daily.co",
      "manifest-src 'self'",
      isDevelopment ? "" : "upgrade-insecure-requests",
    ].join("; "),
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self \"https://daily.co\" \"https://*.daily.co\"), geolocation=(), payment=(), usb=(), browsing-topics=(), accelerometer=(self), gyroscope=(self), magnetometer=(self)",
  },
  !isDevelopment
    ? {
      key: "X-Frame-Options",
      value: "DENY",
    }
    : null,
].filter((header): header is { key: string; value: string } => Boolean(header));

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  trailingSlash: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "assets.science.nasa.gov",
      },
    ],
  },
  async redirects() {
    // Keep the standalone app and its voice requests on the configured runtime.
    return [
      { source: "/ambassadors", destination: "/", permanent: false },
      { source: "/ambassadors/:path((?!portraits/).*)", destination: "/", permanent: false },
      { source: "/embassies/:path*", destination: "/", permanent: false },
      ...["/savannah/:path*", "/api/savannah-voice", "/api/savannah-transcribe"].map((source) => ({
        source,
        has: [{ type: "host" as const, value: "ctrlpluslove.com" }],
        destination: `https://www.ctrlpluslove.com${source}`,
        permanent: false,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/savannah-3/:path*",
        headers: securityHeaders.map((header) => header.key === "Content-Security-Policy" ? { ...header, value: header.value.replace("frame-src 'self' https://daily.co https://*.daily.co", "frame-src 'self' https://daily.co https://*.daily.co https://savannah-meeting-companion.lovable.app") } : header),
      },
      {
        source: "/",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/downloads/ctrl_love_constitution_governance_export.zip",
        headers: [
          { key: "Content-Disposition", value: "attachment; filename=\"ctrl_love_constitution_governance_export.zip\"" },
        ],
      },
    ];
  },
};

export default nextConfig;
