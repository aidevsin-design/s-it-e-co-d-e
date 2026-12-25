import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      /* مسیرهای قدیمی فروشگاه به صفحات واقعی کاتالوگ هدایت می‌شوند. */
      { source: "/bots", destination: "/categories/bots", permanent: false },
      { source: "/wordpress", destination: "/categories/wordpress", permanent: false },
      { source: "/automation", destination: "/categories/automation", permanent: false },
      { source: "/ai", destination: "/products?q=ai", permanent: false },
      { source: "/sellers", destination: "/products", permanent: false },
      { source: "/seller", destination: "/login?mode=signup", permanent: false },
      { source: "/seller/:path*", destination: "/login?mode=signup", permanent: false },
    ];
  },
};

export default nextConfig;
