/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: ['@library/build'],
  // NEXT_DIST_DIR lets a second dev server run beside the usual one (e.g. against scripts/mock-api.mjs).
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // The Figma plugin panel (apps/figma-plugin) reads icon data from here; its iframe has a null origin.
  async headers() {
    return [{ source: '/data/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
  },
};
export default nextConfig;
