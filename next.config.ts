import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: { position: 'bottom-right' },
  experimental: {
    // Magpie renders in the browser only (it reads IndexedDB), so the dev-time
    // instant-navigation check would flag every page. Validate only pages that opt in.
    instantInsights: { validationLevel: 'manual-warning' },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
