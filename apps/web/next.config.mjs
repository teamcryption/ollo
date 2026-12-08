// NEXT_OUTPUT=export builds a static site into out/ for Cloudflare (scripts/build-cf.mjs). All data
// then comes from the API; headers() is not supported in export mode and is only needed locally.
const exportMode = process.env.NEXT_OUTPUT === 'export';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: ['@library/build'],
  // NEXT_DIST_DIR lets a second dev server run beside the usual one (e.g. against scripts/mock-api.mjs).
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  ...(exportMode
    ? {
        output: 'export',
        // Changing the salt renames every build file. Bumped once after a deploy where missing files were
        // briefly cached as 404s for a year; the worker no longer lets that happen (worker/index.ts).
        webpack: (config) => ((config.output.hashSalt = 'ollo-2'), config),
      }
    : {
        // The Figma plugin panel (apps/figma-plugin) reads icon data from here; its iframe has a null origin.
        async headers() {
          return [{ source: '/data/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
        },
      }),
};
export default nextConfig;
