/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // firebase-admin / google libs are server-only; keep them external to the bundle
  experimental: {
    serverComponentsExternalPackages: ["firebase-admin", "@google-analytics/data"],
  },
};

export default nextConfig;
