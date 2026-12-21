const isNetlify = process.env.NETLIFY === "true";
let apiOrigin;

if (isNetlify) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
  let url;
  try {
    url = new URL(apiUrl);
  } catch {
    throw new Error("Set NEXT_PUBLIC_API_URL on Netlify to the public HTTPS API URL ending in /api/v1.");
  }
  if (url.protocol !== "https:" || url.pathname !== "/api/v1" || url.search || url.hash ||
      url.username || url.password || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error("NEXT_PUBLIC_API_URL must be a public HTTPS URL ending in /api/v1 without a trailing slash.");
  }
  apiOrigin = url.origin;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_MEDIA_PROXY: isNetlify ? "true" : "false" },
  images: {
    domains: ["localhost"],
  },
  async rewrites() {
    if (apiOrigin) {
      return [
        { source: "/api/v1/auth/me", destination: apiOrigin + "/api/v1/auth/me" },
        { source: "/api/v1/auth/media-session", destination: apiOrigin + "/api/v1/auth/media-session" },
        { source: "/storage/:path*", destination: apiOrigin + "/storage/:path*" },
      ];
    }
    return [
      {
        source: "/storage/:path*",
        destination: "http://backend:8000/storage/:path*",
      },
    ];
  },
};

module.exports = nextConfig;
