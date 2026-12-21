import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const profiling = process.env.NEXT_PUBLIC_REACT_PERF === '1';

const directoryRoutes = ['/communities/directories', '/communities/directories/:code'];

const nextConfig: NextConfig = {
  // Only the canonical URLs should be addressable. Redirects run before rewrites.
  async redirects() {
    return directoryRoutes.map((destination) => ({
      source: '/ui/:ui(modern|old)' + destination,
      destination,
      permanent: true,
    }));
  },
  // Shared proxies see the public URL before Next chooses the cached variant.
  async headers() {
    return directoryRoutes.map((source) => ({ source, headers: [{ key: 'Cache-Control', value: 'private, no-store' }] }));
  },
  // Keep the public directory URLs stable and cache both interfaces independently.
  async rewrites() {
    return directoryRoutes.flatMap((source) => [
      { source, has: [{ type: 'cookie', key: 'seeditarchive-ui', value: 'old' }], destination: '/ui/old' + source },
      { source, destination: '/ui/modern' + source },
    ]);
  },
  // Profiling output never replaces deployable production output.
  distDir: process.env.REACT_PERF_SCENARIO === '1' ? '.next-perf-dev' : profiling ? '.next-perf' : '.next',
  reactProductionProfiling: profiling,
  productionBrowserSourceMaps: profiling,
  // Define the disabled value too, so production can erase guarded imports.
  env: { NEXT_PUBLIC_REACT_PERF: profiling ? '1' : '0' },
  devIndicators: process.env.REACT_PERF_SCENARIO === '1' ? false : undefined,
  // The web UI is a thin client over the indexer API (INDEXER_API).
  reactStrictMode: true,
  // Scope build-trace root to this app (ignore unrelated parent lockfiles).
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
  // `yarn start` serves dev through portless (https://seeditarchive.localhost), a
  // different origin than the port the dev server binds. Dev-only setting.
  allowedDevOrigins: ['localhost', '*.localhost', '*.seeditarchive.localhost'],
};

export default nextConfig;
