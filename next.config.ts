import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* The public pages (src/lib/html-pages.ts) read these designs at request time */
  outputFileTracingIncludes: {
    "/": ["./src/html/**/*.html"],
    "/**": ["./src/html/**/*.html"],
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "www.donowensfitness.com" },
      { protocol: "https", hostname: "i0.wp.com" },
      { protocol: "https", hostname: "cdn.pixabay.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
