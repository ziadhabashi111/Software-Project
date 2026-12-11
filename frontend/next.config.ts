import type { NextConfig } from "next";

/**
 * The backend's origin when it runs on another host than the frontend, e.g.
 * https://safar-api.example.com (no /api). Unset for local development, where
 * cookies on `localhost` are shared between the two ports.
 */
const backend = process.env.BACKEND_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // The auth cookies must belong to the frontend's origin: otherwise server
  // components never receive them and every private page bounces to login.
  async rewrites() {
    if (!backend) return [];
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
