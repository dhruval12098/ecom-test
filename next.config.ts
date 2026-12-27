import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
const origins = [process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001", process.env.NEXT_PUBLIC_SUPABASE_URL]
  .flatMap((address) => (address ? [new URL(address).origin] : []))
  .join(" ");

// Only our own scripts may run, and only our own backend and login service may be called.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https: ${origins}`,
  "font-src 'self' data:",
  `connect-src 'self' ${origins}${isDevelopment ? " ws:" : ""}`,
  "frame-src https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join("; ");

const storage = process.env.NEXT_PUBLIC_SUPABASE_URL && new URL("/storage/v1/object/public/**", process.env.NEXT_PUBLIC_SUPABASE_URL);

const nextConfig: NextConfig = {
  images: {
    // Only pictures from our own storage are made smaller. Few sizes and a long life keep the number that Vercel counts low.
    remotePatterns: storage ? [storage] : [],
    imageSizes: [128, 256, 384],
    deviceSizes: [640, 828, 1200, 1920],
    minimumCacheTTL: 31 * 24 * 60 * 60,
    // Only for the practice shop, whose storage is on this computer.
    dangerouslyAllowLocalIP: Boolean(storage && storage.hostname === "localhost")
  },
  // The browser tests build into their own folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: policy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }
      ]
    }
  ]
};

export default nextConfig;
