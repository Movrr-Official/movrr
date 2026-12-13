/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
    localPatterns: [
      { pathname: "/**", search: "" },
      {
        pathname: "/images/movrr-brand-activations-swarm.webp",
        search: "?v=917b31edacbc",
      },
      {
        pathname: "/images/movrr-usecase-brand-activations.webp",
        search: "?v=917b31edacbc",
      },
      {
        pathname: "/images/movrr-app-preview-handlebar-v2.webp",
        search: "?v=5805fa560c67",
      },
      {
        pathname: "/images/movrr-app-preview-device.webp",
        search: "?v=2126b9030630",
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [25, 50, 75, 88, 90, 95, 100],
    remotePatterns: [
      ...(process.env.NEXT_PUBLIC_SUPABASE_URL ? [{
        protocol: "https",
        hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
        pathname: "/storage/v1/object/public/reward-catalog/rewards/**",
      }] : []),
      { protocol: "https", hostname: "images.pexels.com", pathname: "/photos/**" },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/:legacy(waitlist|waitlists)",
        destination: "/city-updates",
        permanent: true,
      },
      {
        source: "/nl/:legacy(waitlist|waitlists)",
        destination: "/nl/city-updates",
        permanent: true,
      },
      {
        source: "/en",
        destination: "/",
        permanent: true,
      },
      {
        source: "/en/:path*",
        destination: "/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.movrr.nl" }],
        destination: "https://movrr.nl/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
