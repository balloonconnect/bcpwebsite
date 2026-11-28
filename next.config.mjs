/** @type {import('next').NextConfig} */
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "").hostname;
  } catch {
    return "*.supabase.co";
  }
})();

const nextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 1920],
    remotePatterns: [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/client-gallery/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async redirects() {
    // old artist-shop URLs → new photography pages
    return [
      { source: "/collections/:path*", destination: "/portfolio/", permanent: true },
      { source: "/products/:path*", destination: "/portfolio/", permanent: true },
      { source: "/cart", destination: "/book/", permanent: true },
      { source: "/account", destination: "/client-gallery/", permanent: true },
      { source: "/shipping-returns", destination: "/policies/booking/", permanent: true },
      { source: "/press", destination: "/journal/", permanent: true },
      { source: "/privacy", destination: "/policies/privacy/", permanent: true },
      { source: "/terms", destination: "/policies/photography-terms/", permanent: true },
    ];
  },
};
export default nextConfig;
